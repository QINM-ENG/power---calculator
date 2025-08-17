// 缓存名称和版本
const CACHE_NAME = 'power-calculator-v1';
const ASSETS_TO_CACHE = [
    'index.html',
    'manifest.json',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css'
];

// 安装Service Worker时缓存资源
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                console.log('缓存资源');
                return cache.addAll(ASSETS_TO_CACHE);
            })
            .then(() => self.skipWaiting())
    );
});

// 激活时清理旧缓存
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cache) => {
                    if (cache !== CACHE_NAME) {
                        console.log('删除旧缓存:', cache);
                        return caches.delete(cache);
                    }
                })
            );
        }).then(() => self.clients.claim())
    );
});

// 拦截网络请求，优先使用缓存
self.addEventListener('fetch', (event) => {
    // 对于HTML页面，先尝试网络，失败后使用缓存
    if (event.request.headers.get('Accept').includes('text/html')) {
        event.respondWith(
            fetch(event.request)
                .then((response) => {
                    // 更新缓存
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(event.request, response.clone());
                    });
                    return response;
                })
                .catch(() => {
                    // 网络失败，使用缓存
                    return caches.match(event.request);
                })
        );
        return;
    }

    // 对于其他资源，优先使用缓存
    event.respondWith(
        caches.match(event.request)
            .then((response) => {
                // 缓存命中，返回缓存
                if (response) {
                    return response;
                }

                // 缓存未命中，发起网络请求
                return fetch(event.request).then((response) => {
                    // 只缓存成功的GET请求
                    if (!response || response.status !== 200 || event.request.method !== 'GET') {
                        return response;
                    }

                    // 克隆响应并缓存
                    const responseToCache = response.clone();
                    caches.open(CACHE_NAME)
                        .then((cache) => {
                            cache.put(event.request, responseToCache);
                        });

                    return response;
                });
            })
    );
});
    