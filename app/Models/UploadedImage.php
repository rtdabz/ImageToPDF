<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Casts\Attribute;

class UploadedImage extends Model
{
    protected $fillable = [
        'original_name',
        'stored_name',
        'path',
        'sort_order',
    ];

    protected $appends = ['url'];

    protected function url(): Attribute
    {
        return Attribute::make(
            get: fn () => '/storage/' . $this->path,
        );
    }
}
