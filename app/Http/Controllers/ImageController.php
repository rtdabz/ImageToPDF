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
        ]);

        $imageIds = $request->input('image_ids', []);
        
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

        // Build HTML content for DOMPDF
        $html = '<!DOCTYPE html><html><head><meta charset="utf-8"><style>';
        $html .= '@page { margin: 0px; }';
        $html .= 'body { margin: 0px; padding: 0px; background-color: #ffffff; }';
        $html .= '.page-break { page-break-after: always; text-align: center; width: 100%; }';
        $html .= '.page-break:last-child { page-break-after: avoid; }';
        $html .= 'img { max-width: 210mm; max-height: 297mm; width: auto; height: auto; display: block; margin: 0 auto; }';
        $html .= '</style></head><body>';

        foreach ($orderedImages as $image) {
            if (Storage::disk('public')->exists($image->path)) {
                $fileContent = Storage::disk('public')->get($image->path);
                
                try {
                    // Downscale and compress image to save server memory and PDF file size
                    $img = $manager->read($fileContent);
                    
                    if ($img->width() > 1200 || $img->height() > 1200) {
                        $img->scale(width: 1200, height: 1200); // maintains aspect ratio
                    }
                    
                    $encoded = $img->toJpeg(80);
                    $base64 = base64_encode($encoded->toString());
                    $mimeType = 'image/jpeg';
                } catch (\Exception $e) {
                    // Fallback to raw file if compression fails
                    $base64 = base64_encode($fileContent);
                    $mimeType = Storage::disk('public')->mimeType($image->path) ?: 'image/jpeg';
                }
                
                $html .= '<div class="page-break">';
                $html .= '<img src="data:' . $mimeType . ';base64,' . $base64 . '">';
                $html .= '</div>';
            }
        }
        $html .= '</body></html>';

        $pdf = Pdf::loadHTML($html)->setPaper('a4', 'portrait');
        $pdfContent = $pdf->output();
        
        $timestamp = time();
        $filename = 'merged_' . $timestamp . '.pdf';
        $path = 'merged/' . $filename;

        Storage::disk('public')->put($path, $pdfContent);

        \App\Models\MergedFile::create([
            'display_name' => $request->input('display_name') ?: ('Merged PDF - ' . date('M d, Y h:i A')),
            'filename' => $filename,
            'path' => $path,
            'file_size' => strlen($pdfContent),
            'folder_id' => $request->input('folder_id'),
        ]);

        // Clear workspace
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
}
