<?php

use Illuminate\Support\Facades\Route;

use App\Http\Controllers\ImageController;
use App\Http\Controllers\MergedFileController;
use App\Http\Controllers\FolderController;

Route::get('/', [ImageController::class, 'index']);
Route::post('/images/upload', [ImageController::class, 'upload']);
Route::delete('/images', [ImageController::class, 'destroyAll']);
Route::post('/images/bulk-delete', [ImageController::class, 'bulkDestroy']);
Route::delete('/images/{id}', [ImageController::class, 'destroy']);
Route::put('/images/reorder', [ImageController::class, 'reorder']);
Route::post('/images/merge', [ImageController::class, 'merge']);

Route::get('/storage-library', [MergedFileController::class, 'index']);
Route::delete('/storage-library/{id}', [MergedFileController::class, 'destroy']);
Route::get('/storage-library/{id}/download', [MergedFileController::class, 'download']);
Route::put('/storage-library/{id}/rename', [MergedFileController::class, 'rename']);
Route::post('/storage-library/bulk-delete', [MergedFileController::class, 'bulkDestroy']);
Route::post('/storage-library/bulk-move', [MergedFileController::class, 'bulkMoveToFolder']);


// Folder routes
Route::get('/folders', [FolderController::class, 'index']);
Route::post('/folders', [FolderController::class, 'store']);
Route::put('/folders/{id}/rename', [FolderController::class, 'rename']);
Route::put('/folders/{id}/archive', [FolderController::class, 'archive']);
Route::put('/folders/{id}/restore', [FolderController::class, 'restore']);
Route::get('/storage-library/folder/{id}', [FolderController::class, 'show']);

// Extend merged files routes
Route::put('/storage-library/{id}/archive', [MergedFileController::class, 'archive']);
Route::put('/storage-library/{id}/restore', [MergedFileController::class, 'restore']);
Route::put('/storage-library/{id}/move', [MergedFileController::class, 'moveToFolder']);

// Archive page route
Route::get('/archive', [MergedFileController::class, 'archiveIndex']);
