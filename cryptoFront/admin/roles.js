// Инициализация Telegram WebApp
const tg = window.Telegram.WebApp;
tg.expand();

// Проверка доступа администратора
function checkAdminAccess() {
    // TODO: Добавить проверку через API
    return true;
}

// Загрузка статистики
async function loadStats() {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) {
            showStatus('Ошибка: Необходима авторизация', true);
            window.location.href = 'login.html';
            return;
        }
        
        const response = await fetch('/api/admin/admin_stats', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Ошибка загрузки статистики');
        }

        const stats = await response.json();
        updateStats(stats);
    } catch (error) {
        console.error('Ошибка загрузки статистики:', error);
        showNotification('error', error.message);
    }
}

// Обновление статистики
function updateStats(stats) {
    document.getElementById('totalAdmins').textContent = stats.totalAdmins;
    document.getElementById('activeAdmins').textContent = stats.activeAdmins;
    document.getElementById('totalRoles').textContent = stats.totalRoles;
    document.getElementById('customRoles').textContent = stats.customRoles;
    document.getElementById('todayActions').textContent = stats.todayActions;
    document.getElementById('uniqueAdmins').textContent = stats.uniqueAdmins;
    document.getElementById('lastLogin').textContent = stats.lastLogin;
    document.getElementById('lastLoginAdmin').textContent = stats.lastLoginAdmin;
}

// Загрузка ролей
async function loadRoles() {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) {
            showStatus('Ошибка: Необходима авторизация', true);
            window.location.href = 'login.html';
            return;
        }
        
        const response = await fetch('/api/admin/roles', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Ошибка загрузки ролей');
        }

        const roles = await response.json();
        updateRolesList(roles);
    } catch (error) {
        console.error('Ошибка загрузки ролей:', error);
        showNotification('error', error.message);
    }
}

// Обновление списка ролей
function updateRolesList(roles) {
    const list = document.getElementById('rolesTable');
    list.innerHTML = roles.map(role => `
        <tr>
            <td>${role.name}</td>
            <td>${role.description || '-'}</td>
            <td>${formatPermissions(role.permissions)}</td>
            <td>${role.admins_count}</td>
            <td class="actions">
                <button class="action-btn edit-role" onclick="showEditRoleModal(${role.id})">
                    <i class="icon-edit"></i>
                </button>
                <button class="action-btn delete-role" onclick="deleteRole(${role.id})">
                    <i class="icon-delete"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

// Создание роли
async function createRole(data) {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) {
            showStatus('Ошибка: Необходима авторизация', true);
            window.location.href = 'login.html';
            return;
        }
        
        const response = await fetch('/api/admin/roles', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                name: data.name,
                description: data.description,
                permissions: data.permissions
            })
        });

        if (!response.ok) {
            throw new Error('Ошибка создания роли');
        }

        showNotification('success', 'Роль успешно создана');
        closeModal('createRoleModal');
        loadRoles();
    } catch (error) {
        console.error('Ошибка создания роли:', error);
        showNotification('error', error.message);
    }
}

// Изменение роли пользователя
async function changeUserRole(userId, role) {
    try {
        const token = localStorage.getItem('adminToken');
        if (!token) return;

        const response = await fetch('/api/roles', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                user_id: userId,
                role: role
            })
        });

        if (!response.ok) {
            throw new Error('Ошибка изменения роли');
        }

        showNotification('success', 'Роль успешно изменена');
        loadRoles();
    } catch (error) {
        console.error('Ошибка изменения роли:', error);
        showNotification('error', error.message);
    }
}

// Удаление роли
async function deleteRole(roleId) {
    if (!confirm('Вы уверены, что хотите удалить эту роль?')) {
        return;
    }

    try {
        const response = await fetch(`/api/admin/roles/${roleId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('adminSession')}`
            }
        });

        if (!response.ok) {
            throw new Error('Ошибка удаления роли');
        }

        showNotification('success', 'Роль успешно удалена');
        loadRoles();
    } catch (error) {
        console.error('Ошибка удаления роли:', error);
        showNotification('error', error.message);
    }
}

// Форматирование разрешений
function formatPermissions(permissions) {
    if (!Array.isArray(permissions)) {
        return '-';
    }

    if (permissions.includes('*')) {
        return 'Все разрешения';
    }

    const groups = {};
    permissions.forEach(perm => {
        const [group] = perm.split('.');
        if (!groups[group]) {
            groups[group] = [];
        }
        groups[group].push(perm);
    });

    return Object.entries(groups)
        .map(([group, perms]) => {
            if (perms.includes(`${group}.*`)) {
                return `${capitalizeFirst(group)}: все`;
            }
            return `${capitalizeFirst(group)}: ${perms.length}`;
        })
        .join(', ');
}

// Загрузка администраторов
async function loadAdmins(page = 1, query = '') {
    try {
        const params = new URLSearchParams({
            page_id: page - 1,
            page_size: 10
        });
        if (query) params.append('q', query);

        const response = await fetch(`/api/admin/admins?${params}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('adminSession')}`
            }
        });

        if (!response.ok) {
            throw new Error('Ошибка загрузки администраторов');
        }

        const admins = await response.json();
        updateAdminsList(admins);
        updateAdminFilter(admins);
    } catch (error) {
        console.error('Ошибка загрузки администраторов:', error);
        showNotification('error', error.message);
    }
}

// Обновление списка администраторов
function updateAdminsList(admins) {
    const list = document.getElementById('adminsList');
    list.innerHTML = admins.map(admin => `
        <tr>
            <td>${admin.id}</td>
            <td>${admin.name}</td>
            <td>${admin.role}</td>
            <td><span class="status-badge ${admin.status}">${getStatusText(admin.status)}</span></td>
            <td>${formatDate(admin.lastLogin)}</td>
            <td>${admin.actionsCount}</td>
            <td>
                <div class="table-actions">
                    <button class="action-btn edit-admin" data-admin-id="${admin.id}">
                        <i class="icon-edit"></i>
                    </button>
                    <button class="action-btn ${admin.status === 'active' ? 'block-admin' : 'unblock-admin'}" data-admin-id="${admin.id}">
                        <i class="icon-${admin.status === 'active' ? 'block' : 'unblock'}"></i>
                    </button>
                    <button class="action-btn delete-admin" data-admin-id="${admin.id}">
                        <i class="icon-delete"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

// Обновление фильтра администраторов
function updateAdminFilter(admins) {
    const filter = document.getElementById('adminFilter');
    const uniqueAdmins = [...new Set(admins.map(admin => admin.name))];
    
    filter.innerHTML = `
        <option value="">Все администраторы</option>
        ${uniqueAdmins.map(name => `
            <option value="${name}">${name}</option>
        `).join('')}
    `;
}

// Загрузка истории действий
async function loadHistory(page = 1, filters = {}) {
    try {
        const params = new URLSearchParams({
            page_id: page - 1,
            page_size: 10
        });
        
        if (filters.admin) params.append('admin', filters.admin);
        if (filters.action) params.append('action', filters.action);

        const response = await fetch(`/api/admin/action_history?${params}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('adminSession')}`
            }
        });

        if (!response.ok) {
            throw new Error('Ошибка загрузки истории');
        }

        const actions = await response.json();
        updateActionsList(actions);
    } catch (error) {
        console.error('Ошибка загрузки истории:', error);
        showNotification('error', error.message);
    }
}

// Обновление списка действий
function updateActionsList(actions) {
    const list = document.getElementById('actionsList');
    list.innerHTML = actions.map(action => `
        <tr>
            <td>${formatDate(action.date)}</td>
            <td>${action.admin}</td>
            <td>${getActionText(action.action)}</td>
            <td>${action.object}</td>
            <td>${action.ip}</td>
        </tr>
    `).join('');
}

// Добавление администратора
async function addAdmin(data) {
    try {
        const response = await fetch('/api/admin/admins', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('adminSession')}`
            },
            body: JSON.stringify({
                user_tg_id: data.id,
                role: data.role,
                note: data.note
            })
        });

        if (!response.ok) {
            throw new Error('Ошибка добавления администратора');
        }

        showNotification('success', 'Администратор успешно добавлен');
        hideModal('addAdminModal');
        loadAdmins();
    } catch (error) {
        console.error('Ошибка добавления администратора:', error);
        showNotification('error', error.message);
    }
}

// Экспорт истории
async function exportHistory(format, startDate = null, endDate = null) {
    try {
        const params = new URLSearchParams();
        if (startDate) params.append('start_date', startDate);
        if (endDate) params.append('end_date', endDate);

        const response = await fetch(`/api/admin/action_history/export/${format}?${params}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('adminSession')}`
            }
        });

        if (!response.ok) {
            throw new Error('Ошибка экспорта истории');
        }

        // Скачивание файла
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `history_export.${format}`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
    } catch (error) {
        console.error('Ошибка экспорта:', error);
        showNotification('error', error.message);
    }
}

// Модальные окна
function showModal(id) {
    const modal = document.getElementById(id);
    modal.classList.add('active');
}

function hideModal(id) {
    const modal = document.getElementById(id);
    modal.classList.remove('active');
}

function showConfirmModal(message, onConfirm) {
    const modal = document.getElementById('confirmModal');
    const messageEl = document.getElementById('confirmMessage');
    const confirmBtn = modal.querySelector('.confirm');
    const cancelBtn = modal.querySelector('.cancel');

    messageEl.textContent = message;
    modal.classList.add('active');

    confirmBtn.onclick = () => {
        onConfirm();
        modal.classList.remove('active');
    };

    cancelBtn.onclick = () => {
        modal.classList.remove('active');
    };
}

// Утилиты
function formatDate(date) {
    return new Date(date).toLocaleString('ru-RU', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function getStatusText(status) {
    const statuses = {
        active: 'Активен',
        blocked: 'Заблокирован',
        inactive: 'Неактивен'
    };
    return statuses[status] || status;
}

function getActionText(action) {
    const actions = {
        login: 'Вход в систему',
        user: 'Управление пользователями',
        order: 'Управление ордерами',
        finance: 'Финансовые операции',
        promo: 'Управление промокодами',
        wheel: 'Управление колесом',
        role: 'Управление ролями'
    };
    return actions[action] || action;
}

function capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function showNotification(type, message) {
    // Временно используем alert
    alert(message);
}

// Инициализация страницы
document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    // Загрузка данных
    loadStats();
    loadRoles();
    loadAdmins();
    loadHistory();

    // Обработчик поиска администраторов
    const searchInput = document.getElementById('adminSearch');
    let searchTimeout;

    searchInput.addEventListener('input', () => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            loadAdmins(1, searchInput.value);
        }, 300);
    });

    // Обработчик фильтров истории
    const applyFilter = document.querySelector('.apply-filter');
    applyFilter.addEventListener('click', () => {
        const filters = {
            admin: document.getElementById('adminFilter').value,
            action: document.getElementById('actionFilter').value
        };
        loadHistory(1, filters);
    });

    // Обработчик экспорта
    const exportBtn = document.querySelector('.export-history');
    exportBtn.addEventListener('click', () => {
        // TODO: Показать модальное окно экспорта
        exportHistory('excel');
    });

    // Обработчик создания роли
    const createRoleBtn = document.querySelector('.create-role');
    createRoleBtn.addEventListener('click', () => {
        showModal('createRoleModal');
    });

    // Обработчик добавления администратора
    const addAdminBtn = document.querySelector('.add-admin');
    addAdminBtn.addEventListener('click', () => {
        showModal('addAdminModal');
    });

    // Обработчики модальных окон
    document.querySelectorAll('.modal').forEach(modal => {
        const cancelBtn = modal.querySelector('.cancel');
        const confirmBtn = modal.querySelector('.confirm');

        if (cancelBtn) {
            cancelBtn.onclick = () => {
                modal.classList.remove('active');
            };
        }

        if (confirmBtn && modal.id === 'createRoleModal') {
            confirmBtn.onclick = async () => {
                const data = {
                    name: document.getElementById('roleName').value,
                    description: document.getElementById('roleDescription').value,
                    permissions: Array.from(document.querySelectorAll('input[name="permissions"]:checked'))
                        .map(input => input.value)
                };
                await createRole(data);
            };
        }

        if (confirmBtn && modal.id === 'addAdminModal') {
            confirmBtn.onclick = () => {
                const data = {
                    id: document.getElementById('adminId').value,
                    role: document.getElementById('adminRole').value,
                    note: document.getElementById('adminNote').value
                };
                addAdmin(data);
            };
        }

        if (confirmBtn && modal.id === 'editRoleModal') {
            confirmBtn.onclick = async () => {
                const roleId = modal.dataset.roleId;
                const data = {
                    name: document.getElementById('editRoleName').value,
                    description: document.getElementById('editRoleDescription').value,
                    permissions: Array.from(document.querySelectorAll('input[name="editPermissions"]:checked'))
                        .map(input => input.value)
                };
                await updateRole(roleId, data);
            };
        }
    });

    // Обработчики действий с ролями и администраторами
    document.addEventListener('click', (e) => {
        const target = e.target.closest('button');
        if (!target) return;

        if (target.classList.contains('edit-role')) {
            const roleId = target.closest('tr').dataset.roleId;
            showEditRoleModal(roleId);
        }

        if (target.classList.contains('delete-role')) {
            const roleId = target.closest('tr').dataset.roleId;
            showConfirmModal('Вы уверены, что хотите удалить эту роль?', () => {
                deleteRole(roleId);
            });
        }

        if (target.classList.contains('edit-admin')) {
            const adminId = target.dataset.adminId;
            showEditAdminModal(adminId);
        }

        if (target.classList.contains('block-admin')) {
            const adminId = target.dataset.adminId;
            showConfirmModal('Вы уверены, что хотите заблокировать этого администратора?', () => {
                toggleAdminBlock(adminId, true);
            });
        }

        if (target.classList.contains('unblock-admin')) {
            const adminId = target.dataset.adminId;
            showConfirmModal('Вы уверены, что хотите разблокировать этого администратора?', () => {
                toggleAdminBlock(adminId, false);
            });
        }

        if (target.classList.contains('delete-admin')) {
            const adminId = target.dataset.adminId;
            showConfirmModal('Вы уверены, что хотите удалить этого администратора?', () => {
                deleteAdmin(adminId);
            });
        }
    });
});

// Блокировка/разблокировка администратора
async function toggleAdminBlock(adminId, block) {
    try {
        const response = await fetch('/api/admin/blocked_users', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('adminSession')}`
            },
            body: JSON.stringify({
                user_id: adminId,
                block: block
            })
        });

        if (!response.ok) {
            throw new Error('Ошибка изменения статуса блокировки');
        }

        showNotification('success', `Администратор успешно ${block ? 'заблокирован' : 'разблокирован'}`);
        loadAdmins();
    } catch (error) {
        console.error('Ошибка:', error);
        showNotification('error', error.message);
    }
}

// Обновление роли
async function updateRole(roleId, data) {
    try {
        const response = await fetch(`/api/admin/roles/${roleId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('adminSession')}`
            },
            body: JSON.stringify({
                name: data.name,
                description: data.description,
                permissions: data.permissions
            })
        });

        if (!response.ok) {
            throw new Error('Ошибка обновления роли');
        }

        showNotification('success', 'Роль успешно обновлена');
        closeModal('editRoleModal');
        loadRoles();
    } catch (error) {
        console.error('Ошибка обновления роли:', error);
        showNotification('error', error.message);
    }
}

// Удаление администратора
async function deleteAdmin(adminId) {
    try {
        const response = await fetch(`/api/admin/admins/${adminId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('adminSession')}`
            }
        });

        if (!response.ok) {
            throw new Error('Ошибка удаления администратора');
        }

        showNotification('success', 'Администратор успешно удален');
        loadAdmins();
    } catch (error) {
        console.error('Ошибка удаления администратора:', error);
        showNotification('error', error.message);
    }
}

// Показ модального окна редактирования роли
async function showEditRoleModal(roleId) {
    try {
        const response = await fetch(`/api/admin/roles/${roleId}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('adminSession')}`
            }
        });

        if (!response.ok) {
            throw new Error('Ошибка загрузки данных роли');
        }

        const role = await response.json();
        const modal = document.getElementById('editRoleModal');
        modal.dataset.roleId = roleId;

        document.getElementById('editRoleName').value = role.name;
        document.getElementById('editRoleDescription').value = role.description || '';

        // Устанавливаем разрешения
        document.querySelectorAll('input[name="editPermissions"]').forEach(input => {
            input.checked = role.permissions.includes(input.value);
        });

        modal.classList.add('active');
    } catch (error) {
        console.error('Ошибка:', error);
        showNotification('error', error.message);
    }
}

// Показ модального окна редактирования администратора
async function showEditAdminModal(adminId) {
    try {
        const response = await fetch(`/api/admin/admins/${adminId}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('adminSession')}`
            }
        });

        if (!response.ok) {
            throw new Error('Ошибка загрузки данных администратора');
        }

        const admin = await response.json();
        const modal = document.getElementById('editAdminModal');
        modal.dataset.adminId = adminId;

        // Заполняем поля формы
        document.getElementById('editAdminRole').value = admin.role;
        document.getElementById('editAdminNote').value = admin.note || '';

        modal.classList.add('active');
    } catch (error) {
        console.error('Ошибка:', error);
        showNotification('error', error.message);
    }
}
