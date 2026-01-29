const tg = window.Telegram.WebApp;
// Убедись, что BACKEND_URL совпадает с твоим ngrok
const BACKEND_URL = "https://petrificant-phung-elliptically.ngrok-free.dev";
const API_URL = `${BACKEND_URL}/api`;

tg.expand();
tg.ready();

let userStore = null; 

// 1. Инициализация профиля (аватар и имя в шапке)
function initProfile() {
    const user = tg.initDataUnsafe?.user;
    if (user) {
        document.getElementById('user-name').innerText = user.first_name || user.username;
        if (user.photo_url) {
            const img = document.getElementById('user-photo');
            img.src = user.photo_url;
            img.style.display = 'block';
        }
    }
    // Красим хедер приложения под тему Telegram
    tg.setHeaderColor(tg.themeParams.header_bg_color || tg.themeParams.bg_color);
}

// 2. Проверка: есть ли у юзера свой магазин (чтобы изменить кнопку "My")
async function checkUserStore() {
    const userId = String(tg.initDataUnsafe?.user?.id || 0);
    try {
        const response = await fetch(`${API_URL}/stores/`);
        const stores = await response.json();
        
        // Ищем магазин, где owner_id (из БД) соответствует текущему пользователю
        // Примечание: на бэкенде должна быть логика поиска по tg_id
        userStore = stores.find(s => String(s.owner_id) === userId);
        
        const myBtn = document.getElementById('myBusinessBtn');
        if (userStore) {
            myBtn.innerText = "Shop"; // Если магазин есть
            myBtn.style.background = "var(--btn-color)";
        } else {
            myBtn.innerText = "My"; // Если магазина нет
        }
    } catch (e) {
        console.error("Ошибка при проверке владельца магазина", e);
    }
}

// 3. ЛОГИКА КНОПКИ "MY" / "SHOP"
function handleMyBusiness() {
    if (userStore) {
        // Если магазин есть — ведем в админку этого магазина
        window.location.href = `store_admin.html?id=${userStore.id}`;
    } else {
        // Если нет — на страницу создания
        window.location.href = `create_store.html`;
    }
}

// 4. Загрузка общего каталога магазинов (ИСПРАВЛЕНО)
async function loadCatalog(filter = 'products') {
    const content = document.getElementById('content');
    content.innerHTML = '<p style="text-align:center; opacity:0.5; margin-top:50px;">Загрузка...</p>';

    try {
        const response = await fetch(`${API_URL}/stores/`);
        const stores = await response.json();
        
        // Мапим категории: фронтенд 'products' -> бэкенд 'goods'
        const categoryMap = filter === 'products' ? 'goods' : 'services';
        const filteredStores = stores.filter(s => (s.category || 'goods') === categoryMap);

        if (filteredStores.length === 0) {
            content.innerHTML = `<p style="text-align:center; color:var(--hint-color); margin-top:50px;">Магазинов в этой категории пока нет</p>`;
            return;
        }

        content.innerHTML = filteredStores.map(s => {
            // Исправляем путь к фото: если путь относительный (static/...), добавляем BACKEND_URL
            const avatar = s.avatar_url 
                ? (s.avatar_url.startsWith('http') ? s.avatar_url : `${BACKEND_URL}/${s.avatar_url}`)
                : 'https://via.placeholder.com/60';

            return `
                <div class="store-card" onclick="goToStore(${s.id})">
                    <img src="${avatar}" class="store-img" onerror="this.src='https://via.placeholder.com/60'">
                    <div class="store-info">
                        <h4 class="store-name">${s.name}</h4>
                        <p class="store-cat">${s.description || 'Без описания'}</p>
                        <div style="font-size: 11px; margin-top: 4px; color: var(--btn-color)">
                            ⭐ ${s.rating ? s.rating.toFixed(1) : '5.0'}
                        </div>
                    </div>
                    <span style="color: var(--hint-color); opacity: 0.5; font-size: 20px;">❯</span>
                </div>
            `;
        }).join('');
    } catch (e) {
        console.error("Ошибка каталога:", e);
        content.innerHTML = '<p style="color:red; text-align:center; padding:20px;">Ошибка загрузки каталога</p>';
    }
}

// 5. Функция перехода в конкретный магазин (Публичная витрина)
function goToStore(id) {
    tg.HapticFeedback.impactOccurred('light'); // Виброотклик при нажатии
    window.location.href = `store.html?id=${id}`;
}

// 6. Переключение вкладок
async function switchTab(type, el) {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    el.classList.add('active');
    tg.HapticFeedback.selectionChanged();
    await loadCatalog(type);
}

// ЗАПУСК ПРИ ЗАГРУЗКЕ
async function main() {
    initProfile();
    await checkUserStore();
    // По умолчанию грузим товары
    loadCatalog('products');
}

main();