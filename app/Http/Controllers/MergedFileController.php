<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\MergedFile;
use App\Models\Folder;
use Inertia\Inertia;
use Illuminate\Support\Facades\Storage;

class MergedFileController extends Controller
{
    /**
     * Display a listing of the merged files and folders.
     */
    public function index()
    {
        $folders = Folder::where('is_archived', false)
            ->orderBy('created_at', 'desc')
            ->get();

        $files = MergedFile::where('is_archived', false)
            ->orderBy('created_at', 'desc')
            ->get();

        return Inertia::render('Storage/Index', [
            'folders' => $folders,
            'files' => $files,
        ]);
    }

    /**
     * Remove the specified merged file from storage and database.
     */
    public function destroy($id)
    {
        $file = MergedFile::findOrFail($id);

        if (Storage::disk('public')->exists($file->path)) {
            Storage::disk('public')->delete($file->path);
        }

        $file->delete();

        return redirect()->back()->with('success', 'File deleted successfully.');
    }

    /**
     * Download the specified merged file.
     */
    public function download($id)
    {
        $file = MergedFile::findOrFail($id);

        if (!Storage::disk('public')->exists($file->path)) {
            return redirect()->back()->with('error', 'Physical file does not exist on disk.');
        }

        return Storage::disk('public')->download($file->path, $file->display_name . '.pdf');
    }

    /**
     * Rename the display name of the specified merged file.
     */
    public function rename(Request $request, $id)
    {
        $file = MergedFile::findOrFail($id);

        $request->validate([
            'display_name' => 'required|string|max:100',
        ]);

        $file->display_name = $request->input('display_name');
        $file->save();

        return response()->json([
            'success' => true,
            'display_name' => $file->display_name,
        ]);
    }

    /**
     * Bulk delete selected merged files.
     */
    public function bulkDestroy(Request $request)
    {
        $request->validate([
            'ids' => 'required|array',
            'ids.*' => 'required|integer|exists:merged_files,id',
        ]);

        $ids = $request->input('ids', []);
        $files = MergedFile::whereIn('id', $ids)->get();

        foreach ($files as $file) {
            if (Storage::disk('public')->exists($file->path)) {
                Storage::disk('public')->delete($file->path);
            }
            $file->delete();
        }

        return redirect()->back()->with('success', 'Selected files deleted successfully.');
    }

    /**
     * Bulk move selected merged files to a folder.
     */
    public function bulkMoveToFolder(Request $request)
    {
        $request->validate([
            'ids' => 'required|array',
            'ids.*' => 'required|integer|exists:merged_files,id',
            'folder_id' => 'nullable|integer|exists:folders,id',
        ]);

        $ids = $request->input('ids', []);
        $folderId = $request->input('folder_id');

        MergedFile::whereIn('id', $ids)->update(['folder_id' => $folderId]);

        return redirect()->back()->with('success', 'Selected files moved successfully.');
    }

    /**
     * Archive the specified merged file.
     */
    public function archive($id)
    {
        $file = MergedFile::findOrFail($id);
        
        $file->is_archived = true;
        $file->archived_at = now();
        $file->save();

        return redirect()->back()->with('success', 'File archived successfully.');
    }

    /**
     * Restore the specified merged file from archive.
     */
    public function restore($id)
    {
        $file = MergedFile::findOrFail($id);
        
        $file->is_archived = false;
        $file->archived_at = null;
        $file->save();

        return redirect()->back()->with('success', 'File restored successfully.');
    }

    /**
     * Move the specified file to a folder or to the root level.
     */
    public function moveToFolder(Request $request, $id)
    {
        $file = MergedFile::findOrFail($id);

        $request->validate([
            'folder_id' => 'nullable|integer|exists:folders,id',
        ]);

        $file->folder_id = $request->input('folder_id');
        $file->save();

        return response()->json([
            'success' => true,
        ]);
    }

    /**
     * Display a listing of archived folders and files.
     */
    public function archiveIndex()
    {
        $folders = Folder::where('is_archived', true)
            ->where(function ($query) {
                $query->whereNull('parent_id')
                      ->orWhereHas('parent', function ($q) {
                          $q->where('is_archived', false);
                      });
            })
            ->orderBy('archived_at', 'desc')
            ->get();

        $files = MergedFile::where('is_archived', true)
            ->where(function ($query) {
                $query->whereNull('folder_id')
                      ->orWhereHas('folder', function ($q) {
                          $q->where('is_archived', false);
                      });
            })
            ->orderBy('archived_at', 'desc')
            ->get();

        return Inertia::render('Archive/Index', [
            'folders' => $folders,
            'files' => $files,
        ]);
    }
}
