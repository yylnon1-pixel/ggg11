const tg = window.Telegram.WebApp;
// Проверь актуальность ссылки ngrok!
const API_URL = "https://petrificant-phung-elliptically.ngrok-free.dev/api"; 

let currentType = 'products';

// Инициализация страницы
function initCreatePage() {
    tg.expand();
    tg.ready();
    
    // Настраиваем системную кнопку "Назад"
    tg.BackButton.show();
    tg.BackButton.onClick(() => {
        window.location.href = 'index.html';
    });

    // Красим хедер в цвет темы Telegram
    tg.setHeaderColor(tg.themeParams.bg_color);
}

// Переключение между Товарами и Услугами
function setType(type) {
    currentType = type;
    
    const btnProd = document.getElementById('btn-prod');
    const btnServ = document.getElementById('btn-serv');

    if (type === 'products') {
        btnProd.classList.add('active');
        btnServ.classList.remove('active');
    } else {
        btnServ.classList.add('active');
        btnProd.classList.remove('active');
    }
}

// Главная функция отправки данных
async function processCreate() {
    const nameInput = document.getElementById('shopName');
    const descInput = document.getElementById('shopDesc');
    
    const name = nameInput.value.trim();
    const desc = descInput.value.trim();
    const userId = tg.initDataUnsafe?.user?.id || 0;

    // Валидация
    if (!name) {
        tg.showAlert("Название магазина не может быть пустым!");
        return;
    }

    // Показываем прогресс на главной кнопке Telegram
    tg.MainButton.setText("РЕГИСТРАЦИЯ...").show().showProgress();

    const formData = new FormData();
    formData.append('name', name);
    formData.append('description', desc);
    formData.append('category', currentType);
    formData.append('owner_id', userId);

    try {
        const response = await fetch(`${API_URL}/stores/create`, {
            method: 'POST',
            body: formData
        });

        const result = await response.json();

        if (response.ok) {
            tg.showAlert("Ура! Ваш бизнес успешно создан.");
            // ID берем из ответа сервера (проверь структуру ответа в Python)
            const storeId = result.id || (result.store && result.store.id);
            window.location.href = `store_admin.html?id=${storeId}`;
        } else {
            // Если сработала наша защита "1 юзер = 1 магазин"
            tg.showAlert(result.detail || "Ошибка при создании магазина");
            if (response.status === 400) {
                window.location.href = 'index.html';
            }
        }
    } catch (e) {
        tg.showAlert("Нет связи с сервером. Попробуйте позже.");
        console.error("Fetch error:", e);
    } finally {
        tg.MainButton.hide();
    }
}

// Запуск при загрузке
initCreatePage();