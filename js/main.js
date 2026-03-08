/**
 * Main Entry Point - Democracy Survival Arena
 * Initializes all modules when DOM is ready
 */
document.addEventListener('DOMContentLoaded', () => {
    // Initialize audio (needs user interaction to fully activate)
    AudioManager.init();
    
    // Initialize UI (registration screen)
    UI.init();
    
    // Touch events for mobile
    document.addEventListener('touchstart', () => {
        AudioManager.init();
    }, { once: true });
});
