/**
 * Dice Module - Animated dice roll with UI integration
 * Lightweight: uses CSS animation on the dice face element
 */
const Dice = (() => {
    let rolling = false;
    let diceFace = null;
    let rollCallback = null;

    function init() {
        diceFace = document.getElementById('dice-face');
    }

    /**
     * Roll the dice with animation
     * @returns {Promise<number>} The result (1-6)
     */
    function roll() {
        return new Promise((resolve) => {
            if (rolling) return;
            rolling = true;

            AudioManager.diceRoll();
            diceFace.classList.add('rolling');

            // Animate random numbers
            let count = 0;
            const maxCount = 15;
            const interval = setInterval(() => {
                diceFace.textContent = Math.floor(Math.random() * 6) + 1;
                count++;
                
                if (count >= maxCount) {
                    clearInterval(interval);
                    
                    // Final result
                    const result = Math.floor(Math.random() * 6) + 1;
                    diceFace.textContent = result;
                    diceFace.classList.remove('rolling');
                    rolling = false;
                    
                    AudioManager.diceResult();
                    
                    // Brief delay before resolving
                    setTimeout(() => resolve(result), 200);
                }
            }, 60);
        });
    }

    function isRolling() { return rolling; }

    function setFace(value) {
        if (diceFace) diceFace.textContent = value;
    }

    return { init, roll, isRolling, setFace };
})();
