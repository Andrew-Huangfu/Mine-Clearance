class Minesweeper {
    constructor() {
        this.difficulties = {
            easy: { rows: 10, cols: 10, mines: 10 },
            medium: { rows: 16, cols: 16, mines: 40 },
            hard: { rows: 24, cols: 24, mines: 99 }
        };

        this.currentDifficulty = 'medium';
        this.board = [];
        this.revealed = [];
        this.flagged = [];
        this.gameOver = false;
        this.gameWon = false;
        this.firstClick = true;
        this.timer = 0;
        this.timerInterval = null;
        this.flagCount = 0;

        this.init();
    }

    init() {
        this.setupEventListeners();
        this.resetGame();
    }

    setupEventListeners() {
        document.getElementById('reset-btn').addEventListener('click', () => this.resetGame());
        document.getElementById('difficulty').addEventListener('change', (e) => {
            this.currentDifficulty = e.target.value;
            this.resetGame();
        });
    }

    resetGame() {
        const config = this.difficulties[this.currentDifficulty];
        this.rows = config.rows;
        this.cols = config.cols;
        this.totalMines = config.mines;
        this.flagCount = 0;

        this.board = [];
        this.revealed = [];
        this.flagged = [];
        this.gameOver = false;
        this.gameWon = false;
        this.firstClick = true;

        this.stopTimer();
        this.timer = 0;
        this.updateTimer();
        this.updateMineCount();

        this.createBoard();
        this.renderBoard();
        this.removeGameOverOverlay();
    }

    createBoard() {
        for (let row = 0; row < this.rows; row++) {
            this.board[row] = [];
            this.revealed[row] = [];
            this.flagged[row] = [];
            for (let col = 0; col < this.cols; col++) {
                this.board[row][col] = 0;
                this.revealed[row][col] = false;
                this.flagged[row][col] = false;
            }
        }
    }

    placeMines(excludeRow, excludeCol) {
        let minesPlaced = 0;
        while (minesPlaced < this.totalMines) {
            const row = Math.floor(Math.random() * this.rows);
            const col = Math.floor(Math.random() * this.cols);

            // 避免在第一次点击的位置及其周围放置地雷
            const isNearFirstClick = Math.abs(row - excludeRow) <= 1 && Math.abs(col - excludeCol) <= 1;

            if (this.board[row][col] !== -1 && !isNearFirstClick) {
                this.board[row][col] = -1;
                minesPlaced++;
            }
        }

        this.calculateNumbers();
    }

    calculateNumbers() {
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                if (this.board[row][col] === -1) continue;

                let count = 0;
                for (let dr = -1; dr <= 1; dr++) {
                    for (let dc = -1; dc <= 1; dc++) {
                        if (dr === 0 && dc === 0) continue;
                        const newRow = row + dr;
                        const newCol = col + dc;
                        if (this.isValid(newRow, newCol) && this.board[newRow][newCol] === -1) {
                            count++;
                        }
                    }
                }
                this.board[row][col] = count;
            }
        }
    }

    isValid(row, col) {
        return row >= 0 && row < this.rows && col >= 0 && col < this.cols;
    }

    renderBoard() {
        const gameBoard = document.getElementById('game-board');
        gameBoard.innerHTML = '';
        gameBoard.style.gridTemplateColumns = `repeat(${this.cols}, 30px)`;
        gameBoard.style.gridTemplateRows = `repeat(${this.rows}, 30px)`;

        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                const cell = document.createElement('div');
                cell.className = 'cell';
                cell.dataset.row = row;
                cell.dataset.col = col;

                cell.addEventListener('click', () => this.handleLeftClick(row, col));
                cell.addEventListener('contextmenu', (e) => {
                    e.preventDefault();
                    this.handleRightClick(row, col);
                });

                gameBoard.appendChild(cell);
            }
        }
    }

    handleLeftClick(row, col) {
        if (this.gameOver || this.gameWon) return;
        if (this.revealed[row][col] || this.flagged[row][col]) return;

        if (this.firstClick) {
            this.firstClick = false;
            this.placeMines(row, col);
            this.startTimer();
        }

        if (this.board[row][col] === -1) {
            this.revealCell(row, col);
            this.endGame(false);
            return;
        }

        this.revealCell(row, col);

        if (this.board[row][col] === 0) {
            this.revealAdjacentCells(row, col);
        }

        this.checkWin();
    }

    handleRightClick(row, col) {
        if (this.gameOver || this.gameWon) return;
        if (this.revealed[row][col]) return;

        this.flagged[row][col] = !this.flagged[row][col];
        this.flagCount += this.flagged[row][col] ? 1 : -1;
        this.updateMineCount();
        this.updateCell(row, col);
    }

    revealCell(row, col) {
        if (!this.isValid(row, col) || this.revealed[row][col]) return;

        this.revealed[row][col] = true;
        this.updateCell(row, col);
    }

    revealAdjacentCells(row, col) {
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                if (dr === 0 && dc === 0) continue;
                const newRow = row + dr;
                const newCol = col + dc;

                if (this.isValid(newRow, newCol) &&
                    !this.revealed[newRow][newCol] &&
                    !this.flagged[newRow][newCol]) {

                    this.revealCell(newRow, newCol);

                    if (this.board[newRow][newCol] === 0) {
                        this.revealAdjacentCells(newRow, newCol);
                    }
                }
            }
        }
    }

    updateCell(row, col) {
        const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
        if (!cell) return;

        cell.className = 'cell';

        if (this.flagged[row][col]) {
            cell.classList.add('flagged');
            cell.textContent = '🚩';
        } else if (this.revealed[row][col]) {
            cell.classList.add('revealed');

            if (this.board[row][col] === -1) {
                cell.classList.add('mine');
                cell.textContent = '💣';
            } else if (this.board[row][col] > 0) {
                cell.textContent = this.board[row][col];
                cell.dataset.count = this.board[row][col];
            } else {
                cell.textContent = '';
            }
        } else {
            cell.textContent = '';
        }
    }

    checkWin() {
        let revealedCount = 0;
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                if (this.revealed[row][col]) revealedCount++;
            }
        }

        const totalCells = this.rows * this.cols;
        if (revealedCount === totalCells - this.totalMines) {
            this.endGame(true);
        }
    }

    endGame(won) {
        this.gameOver = !won;
        this.gameWon = won;
        this.stopTimer();

        if (!won) {
            // 显示所有地雷
            for (let row = 0; row < this.rows; row++) {
                for (let col = 0; col < this.cols; col++) {
                    if (this.board[row][col] === -1) {
                        this.revealed[row][col] = true;
                        this.updateCell(row, col);
                    } else if (this.flagged[row][col]) {
                        const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
                        if (cell) cell.classList.add('wrong-flag');
                    }
                }
            }
        }

        this.showGameOverMessage(won);
    }

    showGameOverMessage(won) {
        const overlay = document.createElement('div');
        overlay.className = 'game-over-overlay';
        overlay.style.display = 'flex';
        overlay.id = 'game-over-overlay';

        const message = document.createElement('div');
        message.className = 'game-over-message';

        const title = document.createElement('h2');
        title.textContent = won ? '🎉 恭喜胜利！' : '💥 游戏失败！';

        const text = document.createElement('p');
        text.textContent = won
            ? `用时 ${this.timer} 秒完成！`
            : '踩到地雷了！';

        const restartBtn = document.createElement('button');
        restartBtn.className = 'btn';
        restartBtn.textContent = '重新开始';
        restartBtn.onclick = () => this.resetGame();

        message.appendChild(title);
        message.appendChild(text);
        message.appendChild(restartBtn);
        overlay.appendChild(message);
        document.body.appendChild(overlay);

        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                this.resetGame();
            }
        });
    }

    removeGameOverOverlay() {
        const overlay = document.getElementById('game-over-overlay');
        if (overlay) {
            overlay.remove();
        }
    }

    startTimer() {
        this.timerInterval = setInterval(() => {
            this.timer++;
            this.updateTimer();
        }, 1000);
    }

    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }

    updateTimer() {
        document.getElementById('timer').textContent = this.timer;
    }

    updateMineCount() {
        const remaining = this.totalMines - this.flagCount;
        document.getElementById('mines-count').textContent = remaining;
    }
}

// 初始化游戏
document.addEventListener('DOMContentLoaded', () => {
    new Minesweeper();
});
