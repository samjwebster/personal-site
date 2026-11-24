// An animated grid: "comp pipes" compute per-cell values from noise/modfield over time,
// "render pipes" turn them into shapes. A Pause/Play toggle sits next to Regenerate.
let one_mm, comp, penSize, bgCol, shapeCol;
let cellW, cellH, cellDim;

const FPS = 22;
let globalTimeMult = 0.66;
let animFrame = 0;
let playing = true;
let playButton;

let namedComps = {
    "noise": 0,
    "mod": 1,
    "noise_modOffset": 2,
    "noise_modWarp": 3,
    "modf_noiseOffset": 4,
    "accNoise": 5,
    "travelMf": 6,
    "dualMF": 7,
    "noise_swapdetail": 9
}

let namedRenders = {
    "circle_rect": 1,
    "linesCluster": 4,
    "linesGroup": 5,
    "sketchy": 8,
    "windmill": 9,
    "blocks": 10,
    "focus": 12,
    "growshape": 13,
    "overflowShape": 14,
    "arrows": 15,
    "text": 16,
    "clock": 17,
    "linesInvPow": 18,
    "offsetCirc": 19,
    "hatched": 20,
    "offsetCirc2": 21,
}

function setup() {
    let cnv = createCanvas(window.innerWidth, window.innerHeight);
    cnv.parent("canvas_container");

    dim = min(width, height);
    frameRate(FPS);

    // The original's "paper" was the window at 3px per mm
    one_mm = 3;
    penSize = one_mm / 2;

    bgCol = color('#E3DAC9');
    shapeCol = color(0);

    let reset_button = document.getElementById("reset-button");
    reset_button.onclick = regenerate;

    // Pause/Play toggle, styled like Regenerate
    playButton = document.createElement("button");
    playButton.type = "button";
    playButton.className = reset_button.className;
    playButton.onclick = togglePlaying;
    reset_button.before(playButton);
    updatePlayButton();

    regenerate();
}

function togglePlaying() {
    playing = !playing;
    if (playing) loop();
    else noLoop();
    updatePlayButton();
}

function updatePlayButton() {
    playButton.innerHTML = playing ? "&#10074;&#10074; Pause" : "&#9654; Play";
}

function regenerate() {
    // Render pipes set up drawing styles once in init(), so start each one from the defaults
    resetStyles();
    animFrame = 0;

    let compOption = namedComps[random(Object.keys(namedComps))];
    let renderOption = namedRenders[random(Object.keys(namedRenders))];
    comp = new Composition(compOption, renderOption);

    // Show the first frame even while paused
    if (!playing) redraw();
}

function resetStyles() {
    blendMode(BLEND);
    rectMode(CORNER);
    ellipseMode(CENTER);
    strokeWeight(1);
    strokeCap(SQUARE);
    strokeJoin(MITER);
    stroke(0);
    fill(255);
    textAlign(LEFT, BASELINE);
    textSize(12);
    textFont('sans-serif');
}

function draw() {
    background(bgCol);
    comp.update();
    comp.render();
    animFrame++;
}

function getTime() {
    let timeOffset = 5;
    return timeOffset + (animFrame / FPS) * globalTimeMult;
}

function initCells(rng = [1, 2]) {
    let tgtCellW = random(...rng) * one_mm;
    let numCellsX = ceil(width / tgtCellW);
    cellW = width / numCellsX;

    let tgtCellH = random(...rng) * one_mm;
    let numCellsY = ceil(height / tgtCellH);
    cellH = height / numCellsY;

    cellDim = min(cellW, cellH);

    let cells = [];
    for (let i = 0; i < numCellsX; i++) {
        for (let j = 0; j < numCellsY; j++) {
            let x = i * cellW;
            let y = j * cellH;
            let c = new Cell(x, y, cellW, cellH, i, j);
            cells.push(c);
        }
    }

    return cells;
}

class Cell {
    constructor(x, y, w, h, i, j) {
        this.x = x;
        this.y = y;
        this.w = w;
        this.h = h;
        this.mindim = min(w, h);

        this.ctr = [x + w / 2, y + h / 2];

        this.i = i;
        this.j = j;
        this.key = `${i},${j}`;

        this.compVals = [];
    }

    execute(compFunc) {
        this.compVals = compFunc(this);
    }
}

class Composition {
    constructor(compOption = null, renderOption = null) {
        this.cells = initCells([3.5, 6]);

        this.initCompPipe(compOption);
        this.initRenderPipe(renderOption);
    }

    initCompPipe(option = null) {
        let pipes = COMP_PIPES;

        if (option === null || !Number.isInteger(option) || option < 0 || option >= pipes.length) {
            this.computePipe = new (random(pipes))();
        } else {
            this.computePipe = new pipes[option]();
        }
    }

    initRenderPipe(option = null) {
        let pipes = RENDER_PIPES;

        if (option === null || !Number.isInteger(option) || option < 0 || option >= pipes.length) {
            this.renderPipe = new (random(pipes))();
        } else {
            this.renderPipe = new pipes[option]();
        }

        this.renderPipe.init(this.cells);
    }

    update() {
        this.computePipe.update();
        this.renderPipe.update();
        for (let c in this.cells) {
            this.cells[c].compVals = this.computePipe.comp(this.cells[c]);
        }
    }

    render() {
        for (let c in this.cells) this.renderPipe.render(this.cells[c]);
    }
}
