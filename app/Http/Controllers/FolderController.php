<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Folder;
use App\Models\MergedFile;
use Inertia\Inertia;

class FolderController extends Controller
{
    /**
     * Display a listing of active folders.
     */
    public function index()
    {
        $folders = Folder::where('is_archived', false)
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json($folders);
    }

    /**
     * Store a newly created folder in storage.
     */
    public function store(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:100',
            'parent_id' => 'nullable|integer|exists:folders,id',
        ]);

        Folder::create([
            'name' => $request->input('name'),
            'parent_id' => $request->input('parent_id'),
            'is_archived' => false,
            'archived_at' => null,
        ]);

        return redirect()->back()->with('success', 'Folder created successfully.');
    }

    /**
     * Display the specified folder and its files.
     */
    public function show($id)
    {
        $folder = Folder::where('is_archived', false)->findOrFail($id);
        
        $subfolders = Folder::where('parent_id', $id)
            ->where('is_archived', false)
            ->orderBy('created_at', 'desc')
            ->get();

        $files = MergedFile::where('folder_id', $id)
            ->where('is_archived', false)
            ->orderBy('created_at', 'desc')
            ->get();

        $folders = Folder::where('is_archived', false)
            ->orderBy('name', 'asc')
            ->get();

        return Inertia::render('Storage/FolderView', [
            'folder' => $folder,
            'subfolders' => $subfolders,
            'files' => $files,
            'folders' => $folders,
        ]);
    }

    /**
     * Rename the specified folder.
     */
    public function rename(Request $request, $id)
    {
        $folder = Folder::findOrFail($id);

        $request->validate([
            'name' => 'required|string|max:100',
        ]);

        $folder->name = $request->input('name');
        $folder->save();

        return response()->json([
            'success' => true,
            'name' => $folder->name,
        ]);
    }

    /**
     * Archive the specified folder and all its contents.
     */
    public function archive($id)
    {
        $now = now();
        $this->recursiveArchive($id, $now);

        return redirect()->back()->with('success', 'Folder and its contents archived successfully.');
    }

    /**
     * Recursively archive subfolders and files.
     */
    protected function recursiveArchive($folderId, $now)
    {
        Folder::where('id', $folderId)->update([
            'is_archived' => true,
            'archived_at' => $now,
        ]);

        MergedFile::where('folder_id', $folderId)->update([
            'is_archived' => true,
            'archived_at' => $now,
        ]);

        $subfolders = Folder::where('parent_id', $folderId)->get();
        foreach ($subfolders as $sub) {
            $this->recursiveArchive($sub->id, $now);
        }
    }

    /**
     * Restore the specified folder and all its contents from archive.
     */
    public function restore($id)
    {
        $this->recursiveRestore($id);

        return redirect()->back()->with('success', 'Folder and its contents restored successfully.');
    }

    /**
     * Recursively restore subfolders and files.
     */
    protected function recursiveRestore($folderId)
    {
        Folder::where('id', $folderId)->update([
            'is_archived' => false,
            'archived_at' => null,
        ]);

        MergedFile::where('folder_id', $folderId)->update([
            'is_archived' => false,
            'archived_at' => null,
        ]);

        $subfolders = Folder::where('parent_id', $folderId)->get();
        foreach ($subfolders as $sub) {
            $this->recursiveRestore($sub->id);
        }
    }
}
