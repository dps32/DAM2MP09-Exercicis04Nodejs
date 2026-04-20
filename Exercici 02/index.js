const fs = require("fs").promises;
const readline = require("readline").promises;



class TreasureGame {
    constructor() {
        this.rows = 6;
        this.columns = 8;
        this.totalTreasures = 16;
        this.maxThrows = 32;
        this.startNewGame();
    }

    // iniciamos una partida nueva con estado limpio
    startNewGame() {
        this.treasureBoard = this.createBoard(false);
        this.uncoveredBoard = this.createBoard(false);
        this.throwsLeft = this.maxThrows;
        this.usedThrows = 0;
        this.totalMoves = 0;
        this.foundTreasures = 0;
        this.cheatMode = false;
        this.gameFinished = false;
        this.placeRandomTreasures();
    }

    createBoard(initialValue) {
        // montamos una matriz simple de booleans para tablero y casillas abiertas
        const board = [];
        for (let row = 0; row < this.rows; row++) {
            const boardRow = [];
            for (let column = 0; column < this.columns; column++) {
                boardRow.push(initialValue);
            }
            board.push(boardRow);
        }
        return board;
    }

    placeRandomTreasures() {
        // metemos 16 tesoros en posiciones aleatorias sin repetir casilla
        let placedTreasures = 0;
        while (placedTreasures < this.totalTreasures) {
            const row = Math.floor(Math.random() * this.rows);
            const column = Math.floor(Math.random() * this.columns);
            if (this.treasureBoard[row][column]) {
                continue;
            }
            this.treasureBoard[row][column] = true;
            placedTreasures += 1;
        }
    }

    printBoard() {
        // pintamos tablero visible y, si hay trampa, otro tablero con tesoros reales
        const rowLetters = "ABCDEF";
        const leftHeader = " 01234567";

        if (this.cheatMode) {
            console.log(`${leftHeader}         01234567`);
        } else {
            console.log(leftHeader);
        }

        for (let row = 0; row < this.rows; row++) {
            let visibleLine = rowLetters[row];
            let cheatLine = rowLetters[row];

            for (let column = 0; column < this.columns; column++) {
                visibleLine += this.getVisibleSymbol(row, column);
                cheatLine += this.getCheatSymbol(row, column);
            }

            if (this.cheatMode) {
                console.log(`${visibleLine}        ${cheatLine}`);
            } else {
                console.log(visibleLine);
            }
        }
    }

    getVisibleSymbol(row, column) {
        if (!this.uncoveredBoard[row][column]) {
            return ".";
        }
        if (this.treasureBoard[row][column]) {
            return "T";
        }
        return "x";
    }

    getCheatSymbol(row, column) {
        if (this.treasureBoard[row][column]) {
            return "T";
        }
        return ".";
    }

    printHelp() {
        console.log("Comandes disponibles:");
        console.log("- help / ajuda");
        console.log("- destapar B3");
        console.log("- activar trampa");
        console.log("- desactivar trampa");
        console.log("- activar/desactivar trampa");
        console.log('- guardar partida "nom_guardar.json"');
        console.log('- carregar partida "nom_arxiu.json"');
        console.log("- puntuació");
        console.log("- sortir");
    }

    printScore() {
        const missingTreasures = this.totalTreasures - this.foundTreasures;
        console.log(`Puntuació: ${this.foundTreasures}/${this.totalTreasures}`);
        console.log(`Tirades restants: ${this.throwsLeft}`);
        console.log(`Tresors pendents: ${missingTreasures}`);
    }


    parseCoordinate(rawCoordinate) {
        // aceptamos B3 o 3B y lo convertimos a fila/columna internas
        const compactText = rawCoordinate.toUpperCase().replace(/[\s,]/g, "");
        if (compactText.length !== 2) {
            return null;
        }

        let row = -1;
        let column = -1;
        const first = compactText[0];
        const second = compactText[1];

        if (first >= "A" && first <= "F" && second >= "0" && second <= "7") {
            row = first.charCodeAt(0) - "A".charCodeAt(0);
            column = Number(second);
        } else if (
            first >= "0" &&
            first <= "7" &&
            second >= "A" &&
            second <= "F"
        ) {
            column = Number(first);
            row = second.charCodeAt(0) - "A".charCodeAt(0);
        }

        if (!this.isInsideBoard(row, column)) {
            return null;
        }

        return { row, column };
    }

    isInsideBoard(row, column) {
        if (row < 0 || row >= this.rows) {
            return false;
        }
        if (column < 0 || column >= this.columns) {
            return false;
        }
        return true;
    }


    uncoverCell(row, column) {
        // destapamos una casilla y aplicamos regla de tiradas y final de partida
        if (!this.isInsideBoard(row, column)) {
            console.log("Coordenada fora del tauler.");
            return;
        }

        if (this.uncoveredBoard[row][column]) {
            console.log("Aquesta casella ja estava destapada.");
            return;
        }

        this.uncoveredBoard[row][column] = true;
        this.totalMoves += 1;
        const hasTreasure = this.treasureBoard[row][column];

        if (hasTreasure) {
            this.foundTreasures += 1;
            console.log("Has trobat un tresor.\n");
        } else {
            this.throwsLeft -= 1;
            this.usedThrows += 1;
            console.log("No hi havia tresor en aquesta casella.\n");
        }

        const nearestDistance = this.getNearestTreasureDistance(row, column);
        console.log(
            `El tresor més proper està a distància ${nearestDistance}.`,
        );

        if (this.foundTreasures === this.totalTreasures) {
            this.gameFinished = true;
            console.log(`Has guanyat amb només ${this.totalMoves} tirades`);
            return;
        }

        if (this.throwsLeft <= 0) {
            this.gameFinished = true;
            const missingTreasures = this.totalTreasures - this.foundTreasures;
            console.log(`Has perdut, queden ${missingTreasures} tresors`);
            return;
        }

        if (!hasTreasure) {
            console.log(`Et queden ${this.throwsLeft} tirades.`);
        }
    }


    getNearestTreasureDistance(row, column) {
        // calculamos distancia Manhattan al tesoro no encontrado mas cercano
        if (this.treasureBoard[row][column]) {
            return 0;
        }

        let nearestDistance = -1;
        for (let rowIndex = 0; rowIndex < this.rows; rowIndex++) {
            for (
                let columnIndex = 0;
                columnIndex < this.columns;
                columnIndex++
            ) {
                const hasTreasure = this.treasureBoard[rowIndex][columnIndex];
                const alreadyFound = this.uncoveredBoard[rowIndex][columnIndex];
                if (!hasTreasure || alreadyFound) {
                    continue;
                }

                const distance =
                    Math.abs(rowIndex - row) + Math.abs(columnIndex - column);
                if (nearestDistance === -1 || distance < nearestDistance) {
                    nearestDistance = distance;
                }
            }
        }

        if (nearestDistance === -1) {
            return 0;
        }
        return nearestDistance;
    }


    extractFilePath(rawInput, prefixLength) {
        // limpiamos comillas para poder guardar/cargar con rutas simples
        let filePath = rawInput.substring(prefixLength).trim();
        if (filePath.length === 0) {
            return "";
        }

        const startsWithDouble = filePath.startsWith('"');
        const endsWithDouble = filePath.endsWith('"');
        const startsWithSimple = filePath.startsWith("'");
        const endsWithSimple = filePath.endsWith("'");

        if (startsWithDouble && endsWithDouble && filePath.length >= 2) {
            filePath = filePath.substring(1, filePath.length - 1);
        } else if (startsWithSimple && endsWithSimple && filePath.length >= 2) {
            filePath = filePath.substring(1, filePath.length - 1);
        }

        return filePath.trim();
    }



    async saveGame(filePath) {
        try {
            // guardamos estado completo para seguir la partida luego
            const gameState = {
                rows: this.rows,
                columns: this.columns,
                totalTreasures: this.totalTreasures,
                maxThrows: this.maxThrows,
                throwsLeft: this.throwsLeft,
                usedThrows: this.usedThrows,
                totalMoves: this.totalMoves,
                foundTreasures: this.foundTreasures,
                cheatMode: this.cheatMode,
                gameFinished: this.gameFinished,
                treasureBoard: this.treasureBoard,
                uncoveredBoard: this.uncoveredBoard,
            };
            const textData = JSON.stringify(gameState, null, 2);
            await fs.writeFile(filePath, textData, "utf-8");
            console.log(`Partida guardada a ${filePath}`);
        } catch (error) {
            console.error("Error al guardar la partida:", error.message);
        }
    }


    async loadGame(filePath) {
        try {
            const textData = await fs.readFile(filePath, "utf-8");
            const gameState = JSON.parse(textData);
            if (!this.isValidGameState(gameState)) {
                console.log(
                    "No s'ha pogut carregar la partida: format invàlid.",
                );
                return;
            }

            this.rows = gameState.rows;
            this.columns = gameState.columns;
            this.totalTreasures = gameState.totalTreasures;
            this.maxThrows = gameState.maxThrows;
            this.throwsLeft = gameState.throwsLeft;
            // al cargar, mantenemos tiradas usadas; si no existe, calculamos max - restantes
            if (
                Number.isInteger(gameState.usedThrows) &&
                gameState.usedThrows >= 0 &&
                gameState.usedThrows <= this.maxThrows
            ) {
                this.usedThrows = gameState.usedThrows;
            } else {
                this.usedThrows = this.maxThrows - this.throwsLeft;
            }

            // al cargar mantenemos movimientos totales; si falta, lo reconstruimos
            if (
                Number.isInteger(gameState.totalMoves) &&
                gameState.totalMoves >= 0 &&
                gameState.totalMoves <= this.rows * this.columns
            ) {
                this.totalMoves = gameState.totalMoves;
            } else {
                this.totalMoves = this.countUncoveredCells();
            }
            this.cheatMode = gameState.cheatMode;
            this.treasureBoard = gameState.treasureBoard;
            this.uncoveredBoard = gameState.uncoveredBoard;

            // recalculamos tesoros encontrados por si el json viene tocado
            this.foundTreasures = this.countFoundTreasures();
            this.gameFinished =
                this.foundTreasures >= this.totalTreasures ||
                this.throwsLeft <= 0;

            console.log(`Partida carregada de ${filePath}`);
        } catch (error) {
            console.error("Error al carregar la partida:", error.message);
        }
    }

    countFoundTreasures() {
        let foundCount = 0;
        for (let row = 0; row < this.rows; row++) {
            for (let column = 0; column < this.columns; column++) {
                if (
                    this.treasureBoard[row][column] &&
                    this.uncoveredBoard[row][column]
                ) {
                    foundCount += 1;
                }
            }
        }
        return foundCount;
    }

    countUncoveredCells() {
        let uncoveredCount = 0;
        for (let row = 0; row < this.rows; row++) {
            for (let column = 0; column < this.columns; column++) {
                if (this.uncoveredBoard[row][column]) {
                    uncoveredCount += 1;
                }
            }
        }
        return uncoveredCount;
    }

    isValidGameState(gameState) {
        // validamos estructura minima para evitar romper la partida al cargar
        if (!gameState || typeof gameState !== "object") {
            return false;
        }
        if (gameState.rows !== 6 || gameState.columns !== 8) {
            return false;
        }
        if (gameState.totalTreasures !== 16 || gameState.maxThrows !== 32) {
            return false;
        }
        if (
            !Number.isInteger(gameState.throwsLeft) ||
            gameState.throwsLeft < 0 ||
            gameState.throwsLeft > 32
        ) {
            return false;
        }
        if (
            gameState.usedThrows !== undefined &&
            (!Number.isInteger(gameState.usedThrows) ||
                gameState.usedThrows < 0 ||
                gameState.usedThrows > 32)
        ) {
            return false;
        }
        if (
            gameState.totalMoves !== undefined &&
            (!Number.isInteger(gameState.totalMoves) ||
                gameState.totalMoves < 0 ||
                gameState.totalMoves > 48)
        ) {
            return false;
        }
        if (typeof gameState.cheatMode !== "boolean") {
            return false;
        }
        if (
            !this.isValidBoard(
                gameState.treasureBoard,
                gameState.rows,
                gameState.columns,
            )
        ) {
            return false;
        }
        if (
            !this.isValidBoard(
                gameState.uncoveredBoard,
                gameState.rows,
                gameState.columns,
            )
        ) {
            return false;
        }
        const treasureCount = this.countTrueCells(
            gameState.treasureBoard,
            gameState.rows,
            gameState.columns,
        );
        if (treasureCount !== this.totalTreasures) {
            return false;
        }
        return true;
    }

    isValidBoard(board, rows, columns) {
        if (!Array.isArray(board) || board.length !== rows) {
            return false;
        }

        for (let row = 0; row < rows; row++) {
            if (!Array.isArray(board[row]) || board[row].length !== columns) {
                return false;
            }
            for (let column = 0; column < columns; column++) {
                if (typeof board[row][column] !== "boolean") {
                    return false;
                }
            }
        }

        return true;
    }

    countTrueCells(board, rows, columns) {
        let count = 0;
        for (let row = 0; row < rows; row++) {
            for (let column = 0; column < columns; column++) {
                if (board[row][column]) {
                    count += 1;
                }
            }
        }
        return count;
    }

    async handleCommand(rawInput) {
        // aqui parseamos comandos de texto y llamamos a cada accion
        const command = rawInput.trim();
        if (command.length === 0) {
            return true;
        }

        const lowerCommand = command.toLowerCase();

        if (lowerCommand === "help" || lowerCommand === "ajuda") {
            this.printHelp();
            return true;
        }

        if (
            lowerCommand === "puntuacio" ||
            lowerCommand === "puntuació" ||
            lowerCommand === "puntuacion" ||
            lowerCommand === "puntuación"
        ) {
            this.printScore();
            return true;
        }

        if (lowerCommand === "activar trampa") {
            this.cheatMode = true;
            console.log("Trampa activada.");
            return true;
        }

        if (lowerCommand === "desactivar trampa") {
            this.cheatMode = false;
            console.log("Trampa desactivada.");
            return true;
        }

        if (
            lowerCommand === "activar/desactivar trampa" ||
            lowerCommand === "trampa"
        ) {
            this.cheatMode = !this.cheatMode;

            if (this.cheatMode) {
                console.log("Trampa activada.");
            } else {
                console.log("Trampa desactivada.");
            }
            return true;
        }

        if (lowerCommand.startsWith("destapar")) {
            const coordinateText = command.substring("destapar".length).trim();
            if (coordinateText.length === 0) {
                console.log("Falta coordenada. Exemple: destapar B3");
                return true;
            }

            const coordinate = this.parseCoordinate(coordinateText);
            if (!coordinate) {
                console.log("Coordenada no vàlida. Format vàlid: B3");
                return true;
            }

            this.uncoverCell(coordinate.row, coordinate.column);
            return true;
        }

        if (lowerCommand.startsWith("guardar partida")) {
            const filePath = this.extractFilePath(
                command,
                "guardar partida".length,
            );
            if (!filePath) {
                console.log(
                    "Falta el nom de fitxer. Exemple: guardar partida joc.json",
                );
                return true;
            }
            await this.saveGame(filePath);
            return true;
        }

        if (lowerCommand.startsWith("carregar partida")) {
            const filePath = this.extractFilePath(
                command,
                "carregar partida".length,
            );
            if (!filePath) {
                console.log(
                    "Falta el nom de fitxer. Exemple: carregar partida joc.json",
                );
                return true;
            }
            await this.loadGame(filePath);
            return true;
        }

        if (lowerCommand.startsWith("cargar partida")) {
            const filePath = this.extractFilePath(
                command,
                "cargar partida".length,
            );
            if (!filePath) {
                console.log(
                    "Falta el nom de fitxer. Exemple: cargar partida joc.json",
                );
                return true;
            }
            await this.loadGame(filePath);
            return true;
        }

        if (lowerCommand === "sortir" || lowerCommand === "exit") {
            console.log("Partida tancada.");
            return false;
        }

        console.log("Comanda no vàlida. Escriu 'help' o 'ajuda'.");
        return true;
    }
}

// loop juego
async function main() {
    const game = new TreasureGame();
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
    });

    console.log("Joc: Busca tresors");
    console.log("Escriu 'help' o 'ajuda' per veure les comandes.");

    let keepPlaying = true;
    while (keepPlaying) {
        game.printBoard();
        const command = await rl.question("Escriu una comanda: ");
        keepPlaying = await game.handleCommand(command);

        if (game.gameFinished) {
            game.printBoard();
            keepPlaying = false;
        }
    }

    rl.close();
}

main();
