// Ported from p5 2.x. A grid of cells is shaped by several random modfield field groups,
// which drive each cell's shape, size, rotation, colors and whether it's drawn at all.
let renderGen = null;
let c;

function setup() {
    let cnv = createCanvas(window.innerWidth, window.innerHeight);
    cnv.parent("canvas_container");

    dim = min(width, height);

    let reset_button = document.getElementById("reset-button");
    reset_button.onclick = regenerate;

    regenerate();
}

function regenerate() {
    if(c && c.bgGraphic) c.bgGraphic.remove();
    c = new Composition();
    renderGen = c.render();
    clear();
    loop();
}

function draw() {
    if(renderGen.next().done) noLoop();
}

class Composition {
    constructor() {
        let successfulGeneration = false;
        let max_iters = 5;

        while(!successfulGeneration && max_iters > 0) {
            let result = this.generateEverything();
            if(result === false) {
                max_iters -= 1;
            } else {
                successfulGeneration = true;
            }
        }
    }

    setupQuirks() {
        this.quirks = {};

        // Basic quirks
        this.quirks.renderStyle = random(["normal", "sketchy"]);
        // this.quirks.renderStyle = "normal";

        // Rare quirks
        let quirkRarity = 0.25;

        this.quirks.fieldTypes = Object.keys(modfield.DEFAULT_FIELD_WEIGHTS);
        // "line", "segment", "circle", "oval", "rect", "sine", "vortex", "radial", "mirror", "cellular"
        if(true || random() < quirkRarity) {
            let option = random([0, 1, 2, 3, 4])
            // let option = 4;
            if(option == 0) {
                // Single random field
                this.quirks.fieldTypes = [this.quirks.fieldTypes[floor(random(this.quirks.fieldTypes.length))]];
            } else if(option == 1) {
                // Only shape-like fields
                this.quirks.fieldTypes = ["circle", "oval", "rect", "segment", "cellular"];
            } else if(option == 2) {
                // Only infinite fields
                this.quirks.fieldTypes = ["line", "sine", "vortex", "radial", "mirror"];
            } else if (option == 3) {
                // Only curvy fields
                this.quirks.fieldTypes = ["circle", "oval", "sine", "vortex", "radial", "cellular"];
            } else if (option == 4) {
                // Only line fields
                this.quirks.fieldTypes = ["line", "mirror"];
            } 
        }
        // console.log("Available field types: ", this.quirks.fieldTypes);

        this.quirks.modulatorTypes = Object.keys(modfield.DEFAULT_MODULATOR_WEIGHTS);
        // console.log("Available modulator types: ", this.quirks.modulatorTypes);
        if(random() < quirkRarity) this.quirks.modulatorTypes = [this.quirks.modulatorTypes[floor(random(this.quirks.modulatorTypes.length))]];
        // this.quirks.modulatorTypes = ["constant"];

        this.quirks.aggregatorTypes = Object.keys(modfield.DEFAULT_AGGREGATOR_WEIGHTS);
        // console.log("Available aggregator types: ", this.quirks.aggregatorTypes);
        if(random() < quirkRarity) this.quirks.aggregatorTypes = [this.quirks.aggregatorTypes[floor(random(this.quirks.aggregatorTypes.length))]];
        // this.quirks.aggregatorTypes = ["aggregateWeightedAvg"];

        this.quirks.sizeAffect = "normal";
        if(random() < quirkRarity) this.quirks.sizeAffect = random(["miniscule", "undersized", "oversized", "ginormous"]);

        this.quirks.reallyRandom = random() < quirkRarity;
        // this.quirks.reallyRandom = true;

        this.quirks.modAffectRange = [0.5, 1.0]
        if(this.quirks.sizeAffect in ["miniscule", "undersized"]) this.quirks.modAffect = [0.05, 0.4];
        else if (this.quirks.sizeAffect in ["oversized", "ginormous"]) this.quirks.modAffect = [1.1, 2.0];
        if(this.quirks.reallyRandom) this.quirks.modAffect = random([0.1, 2.0]);

    }

    generateEverything() {
        this.setupQuirks();

        if(this.quirks.sizeAffect == "miniscule") {
            this.cellRes = random(0.0050, 0.0080);
        } else if(this.quirks.sizeAffect == "undersized") {
            this.cellRes = random(0.0090, 0.010);
        } else if(this.quirks.sizeAffect == "oversized") {
             this.cellRes = random(0.0275, 0.04);
        } else if(this.quirks.sizeAffect == "ginormous") {
            this.cellRes = random(0.05, 0.075);
        } else {
            // Normal
            this.cellRes = random(0.0125, 0.025);
        }

        this.cellRes *= min(width, height);

        if(!this.generateColors()) {
            return false;
        }

        if(!this.setupFields()) {
            return false;
        }

        if(!this.generateCells()) {
            return false;
        }

        if(!this.setupRenderModifiers()) {
            return false;
        }

        if(!this.computeCellModifiers()) {
            return false;
        }

        if(!this.generateBg()) {
            return false;
        }
    }

    setupRenderModifiers() {
        let features = [
            { key: 'cull', snapMin: 8 },
            { key: 'space',  snapMin: 8 },
            { key: 'spacerCol', snapMin: 4 },
            { key: 'fill',  snapMin: 8},
            { key: 'rotate', snapChance: 0.66, snapMax: 8 },
            { key: 'size' },
            { key: 'opacity' },
            { key: 'strokeWeight' },
            { key: 'wobble' },
            { key: 'innerR' }
        ];

        this.layerQualities = [];

        let shapeDim = random(0.80, 1.0) * this.cellRes;
        if(this.quirks.sizeAffect == "miniscule") shapeDim *= 0.75;
        else if(this.quirks.sizeAffect == "ginormous") shapeDim *= 1.125;

        let numLayers = 1;
        for(let i = 0; i < numLayers; i++) {
            let q = {};
            q.cullThresh = random(0.10, 0.25);
            q.spaceThresh = random(q.cullThresh + random(0.10, 0.20), q.cullThresh + random(0.30, 0.40));
            q.fillThresh = random(q.spaceThresh + random(0.10, 0.20), q.spaceThresh + random(0.30, 0.40));
            q.angleOffset = random([0, PI/2, PI/4, random(TAU)]);
            q.shapeDim = (i == 0) ? shapeDim : shapeDim * random(0.10, 0.66);//random(0.75, 0.95);
            // q.shapeFunc = null; // Assign in the render function
            q.randomizerChance = 0.075;
            if(this.quirks.reallyRandom) {
                q.randomizerChance = 0.5;
            }

            this.layerQualities.push(q);

            let fill_str = "fillCol_" + str(i);
            features.push({ key: fill_str, snapMin: 12, snapChance: 0.10});
            let stroke_str = "strokeCol_" + str(i);
            features.push({ key: stroke_str, snapMin: 12, snapChance: 0.10});
        }

        if(numLayers > 0) {
            for(let key in this.layerQualities[0]) {
                if(random() < 0.1) { // small chance to unify a layer quality across all layers
                    // console.log("Unifying: ", key);
                    let unifyIdx = floor(random(numLayers));
                    let unifyVal = this.layerQualities[unifyIdx][key];
                    for(let q of this.layerQualities) {
                        q[key] = unifyVal;
                    }
                }
            }
        }

        this.modifierFeatures = buildModifierFeatureRegistry(this.fieldGroups.length, features);

        return true;
    }

    generateColors() {

        this.colors = generateRandomColors();

        // Sort colors
        let sortFuncs = [hue, saturation, brightness, red, green, blue];
        let sortFunc = random(sortFuncs);
        this.colors.sort((a, b) => sortFunc(a) - sortFunc(b));

        if(random() < 0.5) {
            this.colors.reverse();
        }

        return true;
    }

    setupFields() {
        this.fieldGroups = [];
        let numGroups = round(random(1, 4));

        let args = {w: width, h: height};
        let fieldOptions = {
            weightRange: [0.50, 1.0],
            fieldTypes: this.quirks.fieldTypes,
        }
        let modulatorOptions = () => {
            return {
                modulatorTypes: this.quirks.modulatorTypes,
                modAffect: random(this.quirks.modAffectRange),
            }
        }

        // let modulatorOptions = {
        //     modulatorTypes: this.quirks.modulatorTypes,
        //     // modAffect: this.quirks.modAffect,
        // }
        let aggregatorOptions = {
            aggregatorTypes: this.quirks.aggregatorTypes,
        }
        // console.log("generateRandomFieldGroup args: ", args);
        // console.log(fieldOptions, modulatorOptions, aggregatorOptions);

        for(let i = 0; i < numGroups; i++) {
            let fg;
            if(random() < 0.90) { // Regular field group
                args.fieldOptions = fieldOptions;
                args.modulatorOptions = modulatorOptions();
                args.aggregatorOptions = aggregatorOptions;

                fg = modfield.generateRandomFieldGroup(args);
            } else {
                args.groupAFieldOptions = fieldOptions;
                args.groupAmodulatorOptions = modulatorOptions();
                args.groupAaggregatorOptions = aggregatorOptions;

                args.groupBFieldOptions = fieldOptions;
                args.groupBmodulatorOptions = modulatorOptions();
                args.groupBaggregatorOptions = aggregatorOptions;

                args.flipFieldOptions = fieldOptions;
                args.flipFieldModulatorOptions = modulatorOptions();
                args.flipFieldAggregatorOptions = aggregatorOptions;

                fg = modfield.generateRandomFlipFieldGroup(args);
            }

            this.fieldGroups.push(fg);
        }

        return true;
    }

    generateCells() {
        let padding = random() > 0.50 ? random(0.01, 0.04) * min(width, height) : -0.02 * min(width, height);
        // let cellRes = random(0.0075, 0.025) * (min(width, height) - 2*padding);
        // let padding = 0.025 * min(width, height);
        let cellRes = this.cellRes;

        this.cells = [];

        let positions = null;
        let arrangementChoice = random([1, 2, 3, 4]);
        let randomness = random() < 0.75 ? 0 : random(0.05, 0.40)
        randomness = 0;
        if(arrangementChoice === 1) {
            positions = arrangePointsGrid(cellRes, padding, randomness);
        } else if (arrangementChoice === 2) {
            let center = [random(0.1, 0.9) * width, random(0.1, 0.9) * height];
            positions = arrangePointsRadial(cellRes, center, padding, randomness);
        } else if (arrangementChoice === 3) {
            positions = arrangePointsRotatedGrid(cellRes, padding, randomness);
        } else if (arrangementChoice === 4) {
            positions = arrangePointsOffsetGrid(cellRes, padding, randomness);
        }

        let failedGeneration = false;

        for(let pos of positions) {
            let mods = [];
            for(let fg of this.fieldGroups) {
                let modval = fg.mod(pos, false)
                mods.push(modval);
            } 
            if(mods.some((m) => Number.isNaN(m))) {
                failedGeneration = true;
                break;
            }
            this.cells.push(new Cell(pos, mods));
        }

        if(failedGeneration) {
            return false;
        }

        // Normalize modSum to [0, 1]
        for(let c of this.cells) {
            for(let i = 0; i < c.mods.length; i++) {
                c.mods[i] = this.fieldGroups[i].normalize(c.mods[i]);
            }            
        }

        return true;
    }

    computeCellModifiers() {
        let shapeTypes = [
            "square", "rect", "circle", "triangle",
        ];
        let spacerTypes = [
            "dash", "cross",
        ];

        let szRange = [0.50, 1.25];
        if(this.quirks.sizeAffect == "miniscule") szRange = [0.25, 0.50];
        else if(this.quirks.sizeAffect == "undersized") szRange = [0.50, 1.0];
        else if(this.quirks.sizeAffect == "oversized") szRange = [0.75, 1.25];
        else if(this.quirks.sizeAffect == "ginormous") szRange = [1.0, 1.75];
        // szRange = [0.75, 2.0];

        let mf = this.modifierFeatures;

        for(let i = 0; i < this.layerQualities.length; i++) {
            let q = this.layerQualities[i];
            q.shapeType = random() > 0.10 ? random(shapeTypes) : "all";
            if(this.quirks.reallyRandom) q.shapeType = "all";
            q.spacerType = random() > 0.10 ? random(spacerTypes) : "all";
            if(this.quirks.reallyRandom) q.spacerType = "all";
            for(let c of this.cells) {
                let lq = {};

                lq.shapeType = (q.shapeType === 'all') ? random(shapeTypes) : q.shapeType;
                lq.spacerType = (q.spacerType === 'all') ? random(spacerTypes) : q.spacerType;
                
                lq.size = map(mf.size.get(c), 0, 1, ...szRange, true);
                lq.rotate = (mf.rotate.get(c) * TAU) + q.angleOffset;
                lq.shapeDim = q.shapeDim;

                lq.cull = false;
                if(mf.cull.get(c) < q.cullThresh && random() > q.randomizerChance) lq.cull = true;

                lq.space = false;
                if(mf.space.get(c) < q.spaceThresh && random() > q.randomizerChance) lq.space = true;

                // Regular colors
                lq.wobble = lerp(0, 0.075, mf.wobble.get(c));
                lq.spacerCol = wobbleCol(lerpColorsHSB(this.colors, mf.spacerCol.get(c)), lq.wobble);
                lq.strokeCol = wobbleCol(lerpColorsHSB(this.colors, mf["strokeCol_" + str(i)].get(c)), lq.wobble);
                lq.fillCol = wobbleCol(lerpColorsHSB(this.colors, mf["fillCol_" + str(i)].get(c)), lq.wobble);

                lq.opacity = lerp(0.33, 1.0, mf.opacity.get(c));

                
                lq.spacerWeight = lerp(0.125, 1.0, mf.strokeWeight.get(c));
                lq.shapeWeight = lerp(0.25, 2.0, mf.strokeWeight.get(c));

                lq.spacerFill = mf.space.get(c) > q.cullThresh
                lq.shapeFill = mf.fill.get(c) > q.fillThresh || random() < q.randomizerChance

                c.layerQualities.push(lq);
            }
        }
        return true;
    }

    generateBg() {
        let bgGraphic = createGraphics(width, height);
        // push();
        bgGraphic.rectMode(CORNER);
        bgGraphic.colorMode(HSB);
        let bgCol = this.colors[random([0, this.colors.length - 1])];
        bgCol = color(hue(bgCol), saturation(bgCol) * 0.75, brightness(bgCol) * random(0.9, 1.5));
        bgGraphic.background(bgCol);

        // The p5 2.x original's colTrans() switched the global color mode back to RGB from
        // this point on (which affects grayscale stroke() values while rendering)
        colorMode(RGB);
        let colChunkLen = floor(this.colors.length / 3);
        let frontCols = [];
        let backCols = [];
        for(let i = 0; i < colChunkLen; i++) {
            frontCols.push(this.colors[i]);
            backCols.push(this.colors[this.colors.length - 1 - i]);
        }
        if(random() < 0.25) {
            backCols = frontCols;
        } else if(random() < 0.25) {
            frontCols = backCols;
        }
        gradientBackground(frontCols, backCols, bgGraphic);

        // Now, background influenced by the fields
        for (let fg of this.fieldGroups) {
            if("fields" in fg) {
                for(let f of fg.fields) {
                    bgGraphic.blendMode(random([ADD, MULTIPLY, SCREEN, OVERLAY, HARD_LIGHT, SOFT_LIGHT]));
                    if("pos" in f) {
                        let colStart = colTrans(random(this.colors), random(0.25, 0.50))
                        let colEnd = colTrans(random(this.colors), 0);
                        bgRadialGradient(f.pos, 0, f.pos, min(width, height), colStart, colEnd, bgGraphic);
                        bgGraphic.rect(0, 0, width, height);
                    }
                }
            } else {
                continue // skip flip fields for now
            }
        }

        this.bgGraphic = bgGraphic;
        return true;
    }

    *render() {
        clear();
        image(this.bgGraphic, 0, 0);
        blendMode(BLEND);

        yield;
        
        strokeWeight(0.5);
        let skipper = 75;
        let ctr = 0;
        for(let i = 0; i < this.layerQualities.length; i++) {
            for(let c of this.cells) {
                c.render(i, this.quirks.renderStyle);
                
                ctr += 1;
                if(ctr % skipper == 0) yield;
            }
            yield;
        }

        granulate(4);
        yield;
    }
}

class Cell {
    constructor(pos, mods) {
        this.pos = pos;
        this.mods = mods;
        this.layerQualities = [];
    }

    render(i, style) {
        let q = this.layerQualities[i];
        if(q.cull) return;

        shapeCaller(
            style, 
            q.space ? q.spacerType : q.shapeType, 
            this.pos, 
            q.space ? q.rotate + PI/2 : q.rotate, 
            q.space ? q.shapeDim : q.size, 
            q.space ? q.shapeDim * 0.3 : q.shapeDim, 
            q.space ? q.spacerCol : q.strokeCol,
            q.space ? q.spacerCol : q.fillCol,
            q.opacity,
            q.space ? q.spacerFill : q.shapeFill
        );
    }
}

// Spacer funcs take one fewer size argument than shape funcs but are called with the same
// arguments, so inside them: dim = the size, strokeCol = a number (a near-black gray),
// fillCol = the stroke color and fillOpacity = a color. In p5 2.x that made normal spacers
// unfilled outlines and sketchy spacers filled with the stroke color. Kept as it looked.
function shapeCaller(style, type, pos, rot, sz, dim, strokeCol, fillCol, fillOpacity, doFill) {
    let funcs = {
        "normal": {
            "square": normalSquareShape,
            "rect": normalRectShape,
            "circle": normalCircleShape,
            "triangle": normalTriShape,
            "dash": normalDashSpacer,
            "cross": normalCrossSpacer,
        },
        "sketchy": {
            "square": sketchySquareShape,
            "rect": sketchyRectShape,
            "circle": sketchyCircleShape,
            "triangle": sketchyTriShape,
            "dash": sketchyDashSpacer,
            "cross": sketchyCrossSpacer,
        },
    }

    let func = funcs[style][type];
    func(pos, rot, sz, dim, strokeCol, fillCol, fillOpacity, doFill);
}


function pickDistinctIndex(count, excluded = []) {
    if(count <= 1) return 0;

    let candidate = floor(random(count));
    let safety = 0;
    while(excluded.includes(candidate) && safety < 32) {
        candidate = floor(random(count));
        safety += 1;
    }
    return candidate;
}

function createModifierFeature(fieldGroupCount, spec = {}, excludedIndices = []) {
    let index = pickDistinctIndex(fieldGroupCount, excludedIndices);
    
    let snapMin, snapMax;
    if(spec.snapMin && spec.snapMax) {
        snapMin = spec.snapMin;
        snapMax = spec.snapMax;
    } else if(spec.snapMin) {
        snapMin = spec.snapMin;
        snapMax = spec.snapMax ? spec.snapMax : snapMin * 2;
    } else if(spec.snapMax) {
        snapMax = spec.snapMax;
        snapMin = spec.snapMin ? spec.snapMin : floor(snapMax / 2);
    } else {
        snapMin = 2;
        snapMax = 8;
    }

    let snap = random() < (spec.snapChance ?? 0.5) ? 0 : floor(random(snapMin, snapMax == snapMin ? snapMin + 1 : snapMax));

    return {
        key: spec.key,
        index,
        snap,
        get(point) {
            let mod = point.mods[index];
            if(snap > 0) mod = round(mod * snap) / snap;
            return mod;
        },
    };
}

function buildModifierFeatureRegistry(fieldGroupCount, specs) {
    let registry = {};

    for(let spec of specs) {
        let excludedIndices = [];
        if(spec.distinctFrom) {
            for(let key of spec.distinctFrom) {
                if(registry[key]) excludedIndices.push(registry[key].index);
            }
        }

        registry[spec.key] = createModifierFeature(fieldGroupCount, spec, excludedIndices);
    }

    return registry;
}

function generateRandomColors() {
    let sGap = random(0.20, 0.40);
    let sStart = random(0.20, 0.30);
    let sRange = [sStart, sStart + sGap];

    let lRange = [0.3 * random(), 0.9];

    let colors = rampensau.generateColorRamp({
        total: 12,
        hStart: random() * 360,
        hCycles: 1,
        hStartCenter: 0.5,
        // hueList: hueList,
        sRange: sRange,
        lRange: lRange,
    });

    colorMode(HSB);
    colors = colors.map(c => color(c[0], c[1] * 100, c[2] * 100));

    return colors;

}

function gradientBackground(bgCols, accentCols, graphic = null) {
    let numLayers = 5;
    let transparencyAmt = (1/numLayers) * 2;
    if(!graphic) push();
    for(let i = 0; i < numLayers; i++) {
        let randomDir = random() * TAU;

        let pos1 = [width/2 + cos(randomDir)*width*0.66, height/2 + sin(randomDir)*height*0.66];
        let pos2 = [width/2 + cos(randomDir + PI)*width*0.66, height/2 + sin(randomDir + PI)*height*0.66];

        let col1 = random(bgCols);
        let col2 = random(accentCols);

        col1 = colTrans(col1, transparencyAmt);
        col2 = colTrans(col2, transparencyAmt);

        if(random() > 0.5) {
            bgLinearGradient(pos1, pos2, col1, col2, graphic);
        } else {
            let d = dist(...pos1, ...pos2);
            bgRadialGradient(pos1, 0, pos1, d, col1, col2, graphic);
        }

        if(graphic) {
            graphic.noStroke();
            graphic.blendMode(random([BLEND, SCREEN, OVERLAY, HARD_LIGHT, DODGE]));
            graphic.rect(0, 0, width, height);
        } else {
            noStroke();
            blendMode(random([BLEND, SCREEN, OVERLAY, HARD_LIGHT, DODGE]));
            rect(0, 0, width, height);
        }
    }
    if(!graphic) pop();
}

// Gradient fills on a graphics buffer (or the main canvas when graphic is null)
function bgLinearGradient(start, end, colorS, colorE, graphic=null) {
    let ctx = graphic ? graphic.drawingContext : drawingContext;
    let gradient = ctx.createLinearGradient(...start, ...end);
    gradient.addColorStop(0, colorS);
    gradient.addColorStop(1, colorE);
    ctx.fillStyle = gradient;
}

function bgRadialGradient(a, r_a, b, r_b, col_a, col_b, graphic=null) {
    let ctx = graphic ? graphic.drawingContext : drawingContext;
    let gradient = ctx.createRadialGradient(...a, r_a, ...b, r_b);
    gradient.addColorStop(0, col_a);
    gradient.addColorStop(1, col_b);
    ctx.fillStyle = gradient;
}

// lerpColors(), but like p5 2.x (which this was made with): HSB colors interpolate in HSB,
// the shorter way around the hue wheel
function lerpColorsHSB(cols, t) {
    t = constrain(t, 0, 1);
    let i = floor(t * (cols.length - 1));
    let j = min(i + 1, cols.length - 1);
    let f = (t * (cols.length - 1)) - i;

    push();
    colorMode(HSB);
    let a = cols[i], b = cols[j];
    let dh = ((hue(b) - hue(a) + 540) % 360) - 180;
    let col = color(
        (hue(a) + dh * f + 360) % 360,
        lerp(saturation(a), saturation(b), f),
        lerp(brightness(a), brightness(b), f)
    );
    pop();
    return col;
}
