async function handleApiRequest(url, options = {}) {
    try {
        const session = localStorage.getItem('adminSession');
        if (!session) {
            window.location.href = 'login.html';
            return null;
        }

        options.headers = {
            ...options.headers,
            'Authorization': `Bearer ${session}`,
            'Content-Type': 'application/json'
        };

        const response = await fetch(url, options);

        if (response.status === 401 || response.status === 403) {
            localStorage.removeItem('adminSession');
            window.location.href = 'login.html';
            return null;
        }

        if (!response.ok) {
            const errorData = await response.json();
            console.error('API Error:', errorData);
            throw new Error(errorData.detail || 'Ошибка запроса');
        }

        return await response.json();
    } catch (error) {
        console.error('Request error:', error);
        showNotification('error', error.message);
        throw error;
    }
} 