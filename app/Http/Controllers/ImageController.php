<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

use App\Models\UploadedImage;
use Inertia\Inertia;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\DB;
use Barryvdh\DomPDF\Facade\Pdf;

class ImageController extends Controller
{
    /**
     * Display a listing of the uploaded images.
     */
    public function index()
    {
        $images = UploadedImage::orderBy('sort_order', 'asc')->get();
        $folders = \App\Models\Folder::where('is_archived', false)
            ->orderBy('name', 'asc')
            ->get();

        return Inertia::render('Images/Index', [
            'images' => $images,
            'folders' => $folders,
        ]);
    }

    /**
     * Upload one or more images.
     */
    public function upload(Request $request)
    {
        $request->validate([
            'images' => 'required|array',
            'images.*' => 'required|image|mimes:jpeg,jpg,png,webp|max:10240', // max 10MB
        ]);

        $maxSortOrder = UploadedImage::max('sort_order') ?? 0;

        if ($request->hasFile('images')) {
            foreach ($request->file('images') as $file) {
                // Store file in public disk under images folder with unique hashed name
                $path = $file->store('images', 'public');
                
                $maxSortOrder++;

                UploadedImage::create([
                    'original_name' => $file->getClientOriginalName(),
                    'stored_name' => basename($path),
                    'path' => $path,
                    'sort_order' => $maxSortOrder,
                ]);
            }
        }

        return redirect()->back()->with('success', 'Images uploaded successfully.');
    }

    /**
     * Remove the specified image from storage and database.
     */
    public function destroy($id)
    {
        $image = UploadedImage::findOrFail($id);

        // Delete from storage
        if (Storage::disk('public')->exists($image->path)) {
            Storage::disk('public')->delete($image->path);
        }

        // Delete database record
        $image->delete();

        return redirect()->back()->with('success', 'Image deleted successfully.');
    }

    /**
     * Update the sort order of images.
     */
    public function reorder(Request $request)
    {
        $request->validate([
            'orders' => 'required|array',
            'orders.*.id' => 'required|integer|exists:uploaded_images,id',
            'orders.*.sort_order' => 'required|integer',
        ]);

        DB::transaction(function () use ($request) {
            foreach ($request->input('orders') as $order) {
                UploadedImage::where('id', $order['id'])->update([
                    'sort_order' => $order['sort_order'],
                ]);
            }
        });

        return response()->json(['success' => true]);
    }

    /**
     * Merge selected images into a single PDF download.
     */
    public function merge(Request $request)
    {
        set_time_limit(300);
        ini_set('memory_limit', '512M');

        $request->validate([
            'image_ids' => 'required|array',
            'image_ids.*' => 'required|integer|exists:uploaded_images,id',
            'folder_id' => 'nullable|integer|exists:folders,id',
            'display_name' => 'nullable|string|max:100',
            'page_size' => 'nullable|string|in:a4,letter,original',
            'orientation' => 'nullable|string|in:portrait,landscape,auto',
            'margin' => 'nullable|string|in:none,thin,thick',
            'image_fit' => 'nullable|string|in:contain,fill,original',
            'quality' => 'nullable|string|in:low,medium,high,original',
        ]);

        $imageIds = $request->input('image_ids', []);
        $folderId = $request->input('folder_id');
        $displayName = $request->input('display_name');

        $pageSizeOption = $request->input('page_size', 'a4');
        $orientationOption = $request->input('orientation', 'portrait');
        $marginOption = $request->input('margin', 'none');
        $imageFitOption = $request->input('image_fit', 'contain');
        $qualityOption = $request->input('quality', 'medium');

        // Fetch matching images and key by ID to preserve select order
        $images = UploadedImage::whereIn('id', $imageIds)->get()->keyBy('id');

        $orderedImages = [];
        foreach ($imageIds as $id) {
            if (isset($images[$id])) {
                $orderedImages[] = $images[$id];
            }
        }

        if (empty($orderedImages)) {
            return response()->json(['error' => 'No valid images selected.'], 400);
        }

        // Initialize Intervention ImageManager with GD driver
        $manager = new \Intervention\Image\ImageManager(new \Intervention\Image\Drivers\Gd\Driver());

        // Process images & collect metadata
        $processedImages = [];
        foreach ($orderedImages as $image) {
            if (Storage::disk('public')->exists($image->path)) {
                $fileContent = Storage::disk('public')->get($image->path);
                
                try {
                    $img = $manager->read($fileContent);
                    $w = $img->width();
                    $h = $img->height();
                    
                    // Downscale and compress image based on quality selection
                    if ($qualityOption === 'low') {
                        if ($w > 1000 || $h > 1000) {
                            $img->scale(width: 1000, height: 1000); // maintains aspect ratio
                        }
                        $encoded = $img->toJpeg(60);
                    } elseif ($qualityOption === 'medium') {
                        if ($w > 1600 || $h > 1600) {
                            $img->scale(width: 1600, height: 1600);
                        }
                        $encoded = $img->toJpeg(80);
                    } elseif ($qualityOption === 'high') {
                        if ($w > 2400 || $h > 2400) {
                            $img->scale(width: 2400, height: 2400);
                        }
                        $encoded = $img->toJpeg(90);
                    } else { // original quality
                        $encoded = $img->toJpeg(95);
                    }
                    
                    $w = $img->width();
                    $h = $img->height();
                    $base64 = base64_encode($encoded->toString());
                    $mimeType = 'image/jpeg';
                } catch (\Exception $e) {
                    $base64 = base64_encode($fileContent);
                    $mimeType = Storage::disk('public')->mimeType($image->path) ?: 'image/jpeg';
                    $size = @getimagesizefromstring($fileContent);
                    $w = $size ? $size[0] : 800;
                    $h = $size ? $size[1] : 1000;
                }
                
                $processedImages[] = [
                    'base64' => $base64,
                    'mimeType' => $mimeType,
                    'width' => $w,
                    'height' => $h,
                ];
            }
        }

        if (empty($processedImages)) {
            return response()->json(['error' => 'No files could be processed.'], 400);
        }

        // Define margin in points
        $marginPoints = 0;
        if ($marginOption === 'thin') {
            $marginPoints = 28.3; // 10mm
        } elseif ($marginOption === 'thick') {
            $marginPoints = 70.9; // 25mm
        }

        // Generate HTML and CSS for DOMPDF
        $html = '<!DOCTYPE html><html><head><meta charset="utf-8"><style>';
        $html .= 'html, body { margin: 0px; padding: 0px; background-color: #ffffff; width: 100%; height: 100%; }';
        $html .= '.page-table { border-collapse: collapse; padding: 0px; margin: 0px; }';
        $html .= '.page-td { vertical-align: middle; text-align: center; padding: 0px; margin: 0px; }';

        // Add CSS for each page break dynamically based on sizes/margins
        foreach ($processedImages as $i => $pImg) {
            $w = $pImg['width'];
            $h = $pImg['height'];

            // 1. Calculate Page Width and Height in points (72 points = 1 inch)
            // Pixel-to-point approximation (assuming ~96 DPI, 1px = 0.75pt)
            $wPt = $w * 0.75;
            $hPt = $h * 0.75;

            $pageW = 595.28; // Default A4 Portrait Width
            $pageH = 841.89; // Default A4 Portrait Height

            if ($pageSizeOption === 'letter') {
                $pageW = 612.0;
                $pageH = 792.0;
            }

            if ($pageSizeOption === 'original') {
                $pageW = $wPt + (2 * $marginPoints);
                $pageH = $hPt + (2 * $marginPoints);
            } else {
                // Apply orientation for standard sizes (A4/Letter)
                if ($orientationOption === 'landscape') {
                    $temp = $pageW;
                    $pageW = $pageH;
                    $pageH = $temp;
                } elseif ($orientationOption === 'auto') {
                    // Adapt page orientation based on image aspect ratio
                    if ($w > $h) {
                        $temp = $pageW;
                        $pageW = $pageH;
                        $pageH = $temp;
                    }
                }
            }

            // Printable boundaries
            $printableW = $pageW - (2 * $marginPoints);
            $printableH = $pageH - (2 * $marginPoints);

            // CSS rules for this page
            $html .= "@page page_{$i} { size: {$pageW}pt {$pageH}pt; margin: {$marginPoints}pt; } ";
            $html .= ".page_{$i} { page: page_{$i}; page-break-after: always; width: 100%; height: 100%; } ";
            $html .= ".page_{$i}:last-child { page-break-after: avoid; } ";
            $html .= ".table_{$i} { width: {$printableW}pt; height: {$printableH}pt; } ";

            // Fit rules
            if ($imageFitOption === 'contain') {
                $html .= ".img_{$i} { max-width: {$printableW}pt; max-height: {$printableH}pt; width: auto; height: auto; display: block; margin: 0 auto; } ";
            } elseif ($imageFitOption === 'fill') {
                $html .= ".img_{$i} { width: {$printableW}pt; height: {$printableH}pt; display: block; margin: 0 auto; } ";
            } else { // original size (centered, capped at page boundary)
                $html .= ".img_{$i} { width: {$wPt}pt; height: {$hPt}pt; max-width: {$printableW}pt; max-height: {$printableH}pt; display: block; margin: 0 auto; } ";
            }
        }

        $html .= '</style></head><body>';

        // Output pages
        foreach ($processedImages as $i => $pImg) {
            $html .= "<div class=\"page_{$i}\">";
            $html .= "<table class=\"page-table table_{$i}\">";
            $html .= "<tr><td class=\"page-td\">";
            $html .= "<img class=\"img_{$i}\" src=\"data:{$pImg['mimeType']};base64,{$pImg['base64']}\">";
            $html .= "</td></tr>";
            $html .= "</table>";
            $html .= "</div>";
        }

        $html .= '</body></html>';

        // Generate base document configuration
        $basePaperSize = ($pageSizeOption === 'original') ? 'a4' : $pageSizeOption;
        $baseOrientation = ($orientationOption === 'auto') ? 'portrait' : $orientationOption;

        $pdf = Pdf::loadHTML($html)->setPaper($basePaperSize, $baseOrientation);
        $pdfContent = $pdf->output();
        
        $timestamp = time();
        $filename = 'merged_' . $timestamp . '.pdf';
        $path = 'merged/' . $filename;

        Storage::disk('public')->put($path, $pdfContent);

        \App\Models\MergedFile::create([
            'display_name' => $displayName ?: ('Merged PDF - ' . date('M d, Y h:i A')),
            'filename' => $filename,
            'path' => $path,
            'file_size' => strlen($pdfContent),
            'folder_id' => $folderId,
        ]);

        // Clear workspace images
        $images = UploadedImage::all();
        foreach ($images as $img) {
            if (Storage::disk('public')->exists($img->path)) {
                Storage::disk('public')->delete($img->path);
            }
            $img->delete();
        }

        return redirect()->back()->with('success', 'PDF saved to storage and workspace cleared successfully.');
    }

    /**
     * Remove all images from storage and database.
     */
    public function destroyAll()
    {
        $images = UploadedImage::all();
        foreach ($images as $image) {
            if (Storage::disk('public')->exists($image->path)) {
                Storage::disk('public')->delete($image->path);
            }
            $image->delete();
        }

        return redirect()->back()->with('success', 'Workspace cleared successfully.');
    }

    /**
     * Remove selected images from storage and database.
     */
    public function bulkDestroy(Request $request)
    {
        $request->validate([
            'ids' => 'required|array',
            'ids.*' => 'required|integer|exists:uploaded_images,id',
        ]);

        $ids = $request->input('ids');
        $images = UploadedImage::whereIn('id', $ids)->get();

        foreach ($images as $image) {
            if (Storage::disk('public')->exists($image->path)) {
                Storage::disk('public')->delete($image->path);
            }
            $image->delete();
        }

        return redirect()->back()->with('success', 'Selected images deleted successfully.');
    }
}
