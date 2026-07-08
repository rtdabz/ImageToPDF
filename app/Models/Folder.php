<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Folder extends Model
{
    protected $fillable = [
        'name',
        'is_archived',
        'archived_at',
        'parent_id',
    ];

    protected $appends = [
        'files_count',
    ];

    protected $casts = [
        'is_archived' => 'boolean',
        'archived_at' => 'datetime',
    ];

    public function files()
    {
        return $this->hasMany(MergedFile::class);
    }

    public function parent()
    {
        return $this->belongsTo(Folder::class, 'parent_id');
    }

    public function subfolders()
    {
        return $this->hasMany(Folder::class, 'parent_id');
    }

    /**
     * Get the total count of non-archived files, including those in nested subfolders.
     */
    public function getFilesCountAttribute(): int
    {
        $count = $this->files()->where('is_archived', false)->count();

        foreach ($this->subfolders()->where('is_archived', false)->get() as $subfolder) {
            $count += $subfolder->files_count;
        }

        return $count;
    }
}
