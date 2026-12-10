import { loadErpStoreSnapshot } from '../../shared/storeLoader.js';
export async function registerStoreRoutes(app) {
    app.get('/api/v1/store/snapshot', async () => {
        return loadErpStoreSnapshot(app.db);
    });
}
