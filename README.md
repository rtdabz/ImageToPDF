# ImageToPDF Merger

ImageToPDF Merger is a full-stack, unified web application built with **Laravel**, **Inertia.js**, **React**, **TypeScript**, and **Tailwind CSS**. It is designed as an internal LAN tool for uploading multiple images, reordering them, and merging them into a single downloadable PDF. 

---

## Technical Stack
- **Backend:** Laravel 10+ (using Eloquent models and controller-side DOMPDF rendering)
- **Frontend:** Inertia.js (React + TypeScript)
- **Styling:** Tailwind CSS (Dark Modern Theme)
- **PDF Compiler:** barryvdh/laravel-dompdf

---

## XAMPP LAN Deployment Guide

Follow these steps to deploy and run the application on your local area network (LAN) using XAMPP:

### 1. Copy Project Folder
Copy the entire `image-pdf-merger` folder to your XAMPP htdocs directory:
`C:/xampp/htdocs/image-pdf-merger`

### 2. Install Composer Dependencies
Open your terminal in the project directory and install the PHP packages:
```bash
composer install
```

### 3. Setup Environment File
Copy the example environment configuration file:
```bash
copy .env.example .env
```

### 4. Generate Application Key
Generate the Laravel secure application key:
```bash
php artisan key:generate
```

### 5. Set Database Credentials
Configure your database credentials in `.env` to use the MySQL server provided by XAMPP:
1. Open XAMPP Control Panel and start the **Apache** and **MySQL** modules.
2. Open the `.env` file and modify database keys:
   ```env
   DB_CONNECTION=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_DATABASE=image_pdf_merger
   DB_USERNAME=root
   DB_PASSWORD=
   ```
3. Create the database named `image_pdf_merger` inside your local MySQL server (using phpMyAdmin at `http://localhost/phpmyadmin` or command line).

### 6. Run Database Migrations
Run the artisan command to build tables:
```bash
php artisan migrate
```

### 7. Create Storage Link
Make uploaded images publicly accessible by linking Laravel storage directory to public directory:
```bash
php artisan storage:link
```

### 8. Build Frontend Assets
Install node dependencies and run the production compiler build:
```bash
npm install
npm run build
```

### 9. Configure Local LAN URL
Find your server device's Local IP address (e.g. `192.168.1.100` via `ipconfig` on Windows Command Prompt).

Open `.env` and set the `APP_URL` to point to the public routing path:
```env
APP_URL=http://YOUR_LOCAL_IP/image-pdf-merger/public
```
*(Replace `YOUR_LOCAL_IP` with your actual machine IP, for example: `http://192.168.1.50/image-pdf-merger/public`)*

### 10. Access the Application
- Access the web UI directly from your local server browser at:
  `http://localhost/image-pdf-merger/public`
- Other devices connected to the same LAN network can access the app at:
  `http://YOUR_LOCAL_IP/image-pdf-merger/public`

---

## Local Development (Alternative)
For local development and active code editing, you can run:
1. **PHP server:**
   ```bash
   php artisan serve --host=0.0.0.0 --port=8000
   ```
2. **Vite dev server:**
   ```bash
   npm run dev
   ```
This will allow quick-refresh development changes on `http://localhost:8000`.
