// strata.js

// Globals
let generatorInstance; // Reference to Strata render generator
let granulated = false;

function setup() {
    let cnv = createCanvas(window.innerWidth, window.innerHeight);
    cnv.parent("canvas_container");

    let reset_button = document.getElementById("reset-button");
    reset_button.onclick = regenerate;
    
    regenerate();
}

function regenerate() {
    let c = new Strata;
    generatorInstance = c.renderGenerator();
    clear();
    loop();
}

// function setup() {
//     createCanvas(750, 750);

//     let c = new Strata;
//     generatorInstance = c.renderGenerator();

//     clear();
//     loop();
// }

function draw() {
    let nxt = generatorInstance.next();
	if(nxt.done) {
        console.log('DONE')
		noLoop();

        if(!granulated) {
            granulate(5);
            granulated = true;
        }
	}
}

class Strata {
    constructor() {
        this.pal = getPalette({ banks: [basicBank, porcelainBank, complimentaryBank], shuffle: false });

        let focusIndex = this.pal.getRandomIndex();

        // Select a base color from the palette
        this.baseColor = this.pal.getCol(focusIndex);

        // Make the rest of the palette 'monochromatic', which interpolates all other colors in the palette towards the base color by a random amount between 35% and 65%
        // if (random() > 0.3) {
        //     this.pal.makeMonochromatic(true, focusIndex, random(0.35, 0.65));
        // }
        this.p = this.pal.colors;
        
        // Direction in which shadows will be offset
        let a = random()*TAU;
        this.shadowDir = [cos(a), sin(a)]

        // Compose the artwork by setting up the layer sheets to be rendered
        this.compose();
    }

    compose() {
        // Choose a random number of 'layers' to be intertwined
        
        let layerRange = [3, 8];
        let layerCount = round(random(...layerRange));
        // console.log("Layer Count:", layerCount);

        let sheets = [];
        let choices = [];
        for(let i = 0; i < layerCount; i++) {
            if(random() > 0.8) {
                choices.push(random([1, 2]))
            } else {
                choices.push(3)
            }
        }

        // To store the layer with the most individual sheets
        // This will be used in rendering to intertwine the sheets
        let maxSheetCount = 0;

        for(let i = 0; i < layerCount; i ++) {
            // Each layer will go through a gradient as it expands
            // Here, we use randomness to select the starting and ending colors of the gradient
            let pCopy = shuffleArray(this.p);
            let startCol = pCopy[0];
            let endCol = pCopy[1];
            let endType = random();
            if(endType > 0.90) endCol = startCol;
            if(endType > 0.80) endCol = color(0);
            if(endType > 0.70) endCol = color(255);

            // 
            let specialCols = [pCopy[2], pCopy[3], pCopy[4], pCopy[5]];


            let sheetCount = round(random(20, 50));
            if(sheetCount > maxSheetCount) maxSheetCount = sheetCount;
 
            let angleBias = true;
            let angleStart = 0;
            let angleEnd = TAU;
            if(angleBias == true) {
                angleStart = TAU*random();
                angleEnd = angleStart + PI*random();
            }

            let skyDir;
            let choice = choices[i];
            if(choice == 1) {
                skyDir = random([createVector(0, 1), createVector(0, -1)]);
            } else if (choice == 2) {
                skyDir = random([createVector(1, 0), createVector(-1, 0)]);
            } else if (choice == 3) {
                let a = random(angleStart, angleEnd);
                skyDir = createVector(cos(a), sin(a)).normalize();
            } 

            let corner = [0, 0];
            let farCorner = [-width, -height];
            let oppositeCorner = [width, height];
            if(skyDir.x <= 0) {
                corner[0] = width;
                farCorner[0] = 2*width;
                oppositeCorner[0] = 0; 
            } else {
                corner[0] = 0;
                farCorner[0] = -width;
                oppositeCorner[0] = width;
            }

            if(skyDir.y <= 0) {
                corner[1] = height;
                farCorner[1] = 2*height;
                oppositeCorner[1] = 0;
            } else {
                corner[1] = 0;
                farCorner[1] = -height;
                oppositeCorner[1] = height;
            }

            let hypotenuse = sqrt(width**2 + height**2);
            let interval = hypotenuse/(sheetCount-1);

            let skyRot1 = skyDir.copy();
            let skyRot2 = skyDir.copy();
            skyRot1.rotate(PI/2);
            skyRot2.rotate(-PI/2);

            let ptPairs = [];
            let cols = [];
            let shadowmods = [];

            for(let i = 0; i < sheetCount; i++) {
                let linePos = [corner[0] + skyDir.x*(interval*i), corner[1]+skyDir.y*(interval*i)];

                let off1 = [linePos[0] + skyRot1.x*(hypotenuse*10), linePos[1] + skyRot1.y*(hypotenuse*10)];
                let off2 = [linePos[0] + skyRot2.x*(hypotenuse*10), linePos[1] + skyRot2.y*(hypotenuse*10)];

                let t = i/(sheetCount-2);
                let col = lerpColor(startCol, endCol, t);

                ptPairs.push([off1, off2]);
                cols.push(col);

                shadowmods.push(lerp(2, 4.5, t));
            }

            let thisSheets = [];

            for(let i = 0; i < sheetCount; i++) {
                let off1 = ptPairs[i][0];
                let off2 = ptPairs[i][1];
                let col = cols[i];

                let linePts = [];
                linePts.push(off1);
                let wobblyChance = 1;
                if(random() <= wobblyChance) {
                    let offDist = dist(...off1, ...off2);
                    let hypRatio = (hypotenuse*1.5)/offDist; // with little extra to be safe

                    let wobbleStart = lerpPtClamped(off1, off2, 0.5-(hypRatio/2));
                    let wobbleEnd = lerpPtClamped(off1, off2, 0.5+(hypRatio/2));

                    let linePtsCount = dist(...wobbleStart, ...wobbleEnd)/2;

                    let factor = min(width, height)

                    let curveStrength =  factor*0.2;
                    let curveDetail = factor*0.00075;

                    let roughStrength = factor*0.005;
                    let roughDetail = factor*0.05;
                    
                    for(let j = 1; j < linePtsCount; j++) {
                        let t = j/(linePtsCount);

                        let currPt = lerpPtClamped(wobbleStart, wobbleEnd, t);
                        let currPtN = posToUV(...currPt);
                        let curveN = noise(currPtN[0]*curveDetail, currPtN[1]*curveDetail);
                        let curvePt = [
                            currPt[0] + curveStrength*cos(curveN*TAU),
                            currPt[1] + curveStrength*sin(curveN*TAU)
                        ];

                        let curvePtN = posToUV(...curvePt);
                        let roughN = noise(curvePtN[0]*roughDetail, curvePtN[1]*roughDetail);
                        let roughPt = [
                            curvePt[0] + roughStrength*cos(roughN*TAU),
                            curvePt[1] + roughStrength*sin(roughN*TAU)
                        ];
                        linePts.push(roughPt);
                    }
                } 

                linePts.push(off2);

                let masks = [new Mask([0, 0], "polygon", {"pts": [...linePts, farCorner]})];

                // let style = random([null, "speckled", "scratched", "marbled", "gridded"]);
                let style = random([null, "speckled", "scratched", "marbled", "gridded"]);

                let styleData = {
                    "col": specialCols[0]
                };

                let s = new Sheet(col, masks, shadowmods[i], this.shadowDir, style, styleData);
                thisSheets.push(s);
            }

            sheets.push(thisSheets);
        }

        sheets = shuffleArray(sheets);

        let hasRendered = [];
        for(let i = 0; i < layerCount; i++) {
            hasRendered.push([]);
        }

        this.renderInfo = {
            "sheets": sheets,
            "maxSheetCount": maxSheetCount,
            "layerCount": layerCount,
            "hasRendered": hasRendered
        }
    }

    *renderGenerator() {
        background(this.p[0]);

        let sheets = this.renderInfo.sheets;
        let maxSheetCount = this.renderInfo.maxSheetCount;
        let layerCount = this.renderInfo.layerCount;
        let hasRendered = this.renderInfo.hasRendered;

        for(let i = floor(maxSheetCount/4); i < maxSheetCount; i++) {
            let t = i/(maxSheetCount-1);
            for(let j = 0; j < layerCount; j++) {
                let index = floor(lerp(0, (sheets[j].length)-1, t));
                if((hasRendered[j].length == 0 || hasRendered[j][hasRendered[j].length-1] < index)) {
                    // Ok we're gonna render it. is it even on screen?
                    let numPtsInMask = sheets[j][index].masks[0].data.pts.length
                    for(let test = 0; test < 25; test++) {
                        let currTestPt = sheets[j][index].masks[0].data.pts[floor(random()*numPtsInMask)];
                        if((currTestPt[0] > 0 && currTestPt[0] < width && currTestPt[1] > 0 && currTestPt[1] < height) || numPtsInMask == 3) { // If it's on screen...
                            sheets[j][index].render();
                            hasRendered[j].push(index);
                            yield 1;
                            break;
                        }
                    }
                };
            }
        }
    }
}