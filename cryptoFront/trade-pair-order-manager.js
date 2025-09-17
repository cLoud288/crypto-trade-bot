class OrderManager {
    constructor(symbol) {
        this.symbol = symbol;
        this.activeOrders = [];
        this.inactiveOrders = [];
        this.refreshUntil = new Date().getTime() - this.POLLING_INTERVAL;
        this.POLLING_INTERVAL = 2000; // 2 секунды
    }

    hasActiveOrders() {
        return this.activeOrders.length > 0;
    }

    // Фоновое обновление ордеров
    startBackgroundPolling() {
        if (this.refreshUntil >= new Date().getTime()) {
            this.updateActiveOrders();
            setTimeout(() => this.startBackgroundPolling(), this.POLLING_INTERVAL);  // Запросить снова через 2 секунды
        } else {
            console.log("Нет активных ордеров, фоновое обновление остановлено.");
        }
    }

    async forceRefreshOrders() {
        console.log('Принудительное обновление ордеров...');
        const allOrders = await this.fetchAllOrders();
        this.updateOrdersList(allOrders); 
    }

    async fetchAllOrders() {
        try {
            const response = await fetch(`/api/orders`);
            const data = await response.json();
            for (let order of data) {
                if (order.status === 'active') {
                    this.activeOrders.push(order);
                } else {
                    this.inactiveOrders.push(order);
                }
            }
        } catch (error) {
            console.error('Ошибка при получении списка ордеров:', error);
            return [];
        }
    }

    // Обновление списка ордеров (активных и неактивных)
    updateOrdersList(orders) {
        this.activeOrders = orders.filter(order => order.status === 'active');
        this.inactiveOrders = orders.filter(order => order.status === 'inactive');
        console.log('Список ордеров обновлен:', orders);
    }

    // Метод для получения списка ордеров по фильтру
    getOrderList(filter) {
        if (filter === 'active') {
            return this.activeOrders;
        } else if (filter === 'inactive') {
            return this.inactiveOrders;
        } else if (filter === 'all') {
            return [...this.activeOrders, ...this.inactiveOrders];
        }
        return [];
    }
    async updateActiveOrders(){
        const response = await fetch(`/api/orders`);
        const data = await response.json();
        for (let order of data) {
            if (order in this.activeOrders) {
                this.
            }
        }
    }
}
