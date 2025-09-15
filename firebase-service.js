// Firebase Service Functions - Replace ALL localStorage
class FirebaseService {
    constructor() {
        this.db = window.db;
        this.firestore = window.firebaseFirestore;
        this.cache = new Map(); // Local cache for better performance
    }

    // Generic save function
    async saveData(collection, data) {
        try {
            const docRef = this.firestore.doc(this.db, collection, 'data');
            await this.firestore.setDoc(docRef, { data: JSON.stringify(data) });
            this.cache.set(collection, data);
            console.log(`${collection} saved to Firebase`);
            return true;
        } catch (error) {
            console.error(`Error saving ${collection}:`, error);
            // Fallback to localStorage if Firebase fails
            localStorage.setItem(`transport_${collection}`, JSON.stringify(data));
            return false;
        }
    }

    // Generic get function
    async getData(collection, defaultValue = []) {
        try {
            // Check cache first
            if (this.cache.has(collection)) {
                return this.cache.get(collection);
            }

            const docRef = this.firestore.doc(this.db, collection, 'data');
            const docSnap = await this.firestore.getDoc(docRef);
            
            if (docSnap.exists()) {
                const data = JSON.parse(docSnap.data().data);
                this.cache.set(collection, data);
                return data;
            } else {
                // Initialize with default value if doesn't exist
                await this.saveData(collection, defaultValue);
                return defaultValue;
            }
        } catch (error) {
            console.error(`Error getting ${collection}:`, error);
            // Fallback to localStorage
            const fallback = localStorage.getItem(`transport_${collection}`);
            return fallback ? JSON.parse(fallback) : defaultValue;
        }
    }

    // Real-time listener setup
    setupRealtimeListener(collection, callback) {
        const docRef = this.firestore.doc(this.db, collection, 'data');
        return this.firestore.onSnapshot(docRef, (doc) => {
            if (doc.exists()) {
                const data = JSON.parse(doc.data().data);
                this.cache.set(collection, data);
                callback(data);
            }
        });
    }
}

// Create global Firebase service instance
window.firebaseService = new FirebaseService();
