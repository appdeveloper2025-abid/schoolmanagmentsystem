const CACHE_NAME = 'aims-v1.0.0';
const urlsToCache = [
  './',
  './index.html',
  './add-student.html',
  './view-students.html',
  './finance.html',
  './student-report.html',
  './student-results.html',
  './fee-settings.html',
  './settings.html',
  './upload-excel.html',
  './generate-excel.html',
  './edit-student.html',
  './css/style.css',
  './css/dashboard.css',
  './js/app.js',
  './js/database.js',
  './js/auth.js',
  './js/utils.js',
  './js/students.js',
  './js/finance.js',
  './js/results.js',
  './js/settings.js',
  './js/reports.js',
  './js/charts.js',
  './js/pwa.js',
  './images/logo.png',
  './manifest.json',
  'https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css',
  'https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(urlsToCache))
  );
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        if (response) {
          return response;
        }
        return fetch(event.request);
      }
    )
  );
});