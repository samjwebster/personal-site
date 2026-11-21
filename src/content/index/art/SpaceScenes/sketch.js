let p;
let ditherPalette;

function setup() {
    let cnv = createCanvas(window.innerWidth, window.innerHeight);
    cnv.parent("canvas_container");

    noLoop();
    pixelDensity(1);  

    dim = min(width, height);

    let reset_button = document.getElementById("reset-button");
    reset_button.onclick = regenerate;
    
    regenerate();
}

function regenerate() {
    p = getPalette({ banks: [basicBank, porcelainBank, complimentaryBank, albersBank, bauhausBank], shuffle: false });
    p.shuffle();

    ditherPalette = [];
    push();
    colorMode(HSB);
    for(let col of p.colors) {

        ditherPalette.push(col);

        let darkness_count = 4;

        for(let i = 0; i < darkness_count; i++) {
            ditherPalette.push(color(
                hue(col),
                saturation(col) * random(0.50, 1.50),
                map(i, 1, darkness_count, 0, 100),
            ));
        }
    }
    pop();
    ditherPalette.push(color(0));
    ditherPalette.push(color(255));

    background(p.get(0));

    space();

    galaxy();

    solarSystem();

    // let ditherRes = 128;

    let ditherPct = 0.008 * min(width,height);
    let nw = floor(width/ditherPct);
    let nh = floor(height/ditherPct);
    dither(ditherPalette, nw, nh);

    granulate(3);
}


// function setup() {
//     createCanvas(1024, 1024);
//     pixelDensity(1);  

//     p = getPalette({ banks: [basicBank, porcelainBank, complimentaryBank, albersBank, bauhausBank], shuffle: false });
//     // p.saturate(1);
//     p.shuffle();

//     ditherPalette = [];
//     push();
//     colorMode(HSB);
//     for(let col of p.colors) {

//         ditherPalette.push(col);

//         let darkness_count = 4;

//         for(let i = 0; i < darkness_count; i++) {
//             ditherPalette.push(color(
//                 hue(col),
//                 saturation(col) * random(0.50, 1.50),
//                 map(i, 1, darkness_count, 0, 100),
//             ));
//         }
//     }
//     pop();
//     ditherPalette.push(color(0));
//     ditherPalette.push(color(255));

    // for(let i = 0; i < ditherPalette.length; i++) {
    //     let col = ditherPalette[i];
    //     fill(col);
    //     rect(i * 10, 0, 10, height);
    // }


// }

// function draw() {
//     // waves();
//     space();

//     galaxy();

//     solarSystem();


//     let ditherRes = 128;
//     dither(ditherPalette, ditherRes, ditherRes);

//     granulate(3);
// }

function space() {
    let spaceCol = p.r();
    colorMode(HSB);
    spaceCol = color(
        hue(spaceCol),
        saturation(spaceCol) * random(0.5, 1.5),
        100 * random(0.02, 0.06)
    );
    background(spaceCol);

    let starCount = random(50, 250);
    let starSize = random(0.66, 1.33);
    noStroke();

    for(let i = 0; i < starCount; i++) {
        let x = random(width);
        let y = random(height);
        let r = starSize * (0.01 * width) * lerp(0.5, 1, map(noise(x/width, y/height), 0.25, 0.75, 0, 1, true));
        let col = p.r();
        col = color(
            hue(col),
            saturation(col) * random(0.5, 1.5),
            random(0.8, 0.95) * 100
        );
        fill(col);
        circle(x, y, r);
    }
}

function galaxy() {
    push();
    let galaxyGraphic = createGraphics(width, height);
    galaxyGraphic.push();
    colorMode(HSB);
    galaxyGraphic.colorMode(HSB);


    let nd1 = 0.5;
    let nd2 = 3;
    let nd3 = 0.1;

    let blobCount = random(25, 250);
    let galaxyColA = p.r();
    let galaxyColB = p.r();

    let transparentColA = color(
        red(galaxyColA),
        green(galaxyColA),
        blue(galaxyColA),
        0
    );
    galaxyGraphic.background(transparentColA);
    galaxyGraphic.noStroke();

    for(let i = 0; i < blobCount; i++) {
        let x = random()*width;
        let y = random()*height;

        let n1 = noise(x/width * nd1, y/height * nd1);
        let n2 = noise(x/width * nd2, y/height * nd2);
        let n3 = noise(x/width * nd3, y/height * nd3);

        n1 = map(n1, 0.25, 0.75, 0, 1, true);   
        n2 = map(n2, 0.25, 0.75, 0, 1, true);
        n3 = map(n3, 0.25, 0.75, 0, 1, true);

        let col = lerpColor(galaxyColA, galaxyColB, n1);
        colorMode(HSB);
        col = color(
            hue(col),
            saturation(col) * random(0.9, 1.1),
            brightness(col) * random(0.9, 1.1),
        );

        colorMode(RGB);
        col = color(
            red(col),
            green(col),
            blue(col),
            n2 * 12
        );

        galaxyGraphic.fill(col);

        if(random() > 0.5) {
            // Ellipse
            let w = width * random(0.1, 0.25) * n3;
            let h = width * random(0.1, 0.25) * n3;
            galaxyGraphic.ellipse(x, y, w, h);
        } else {
            // Rect
            let w = width * random(0.1, 0.25) * n3;
            let h = width * random(0.1, 0.25) * n3;
            galaxyGraphic.rect(x - w/2, y - h/2, w, h);
        }

    }

    galaxyGraphic.filter(BLUR, 8);
    image(galaxyGraphic, 0, 0, width, height);
    pop();
}

function solarSystem() {
    push();
    colorMode(RGB);

    let planetCount = random(6, 13);

    push();
    colorMode(HSB);
    let sunCol = p.r();
    sunCol = color(
        hue(sunCol),
        saturation(sunCol) * random(0.25, 0.5),
        random(0.8, 0.9) * 100,
    );

    let sunLightCol = color(
        hue(sunCol),
        saturation(sunCol) * random(0.5, 1),
        random(0.9, 1.0) * 100
    );
    sunLightCol.setAlpha(random(0.1, 0.35));
    pop();
    
    let sunIndex = floor(random(planetCount));

    let sun = (x, y, r, col) => {
        drawingContext.filter = 'blur(8px)';
        if (random() < 0.90) { // glare
            let glareChoice = random();
            if(glareChoice < 0.33) { // blades
                let bladeCount = random(4, 9);
                let glareR = r * random(1.5, 2.5);
                let glareBend = r * random(0.01, 0.10);

                for(let i = 0; i < bladeCount; i++) {
                    let p = randPosOnCircle(x, y, r/8);
                    let a = random(TAU);
                    let bladeStart = [p[0] + cos(a) * glareR/2, p[1] + sin(a) * glareR/2];
                    let bladeEnd = [p[0] + cos(a + PI) * glareR/2, p[1] + sin(a + PI) * glareR/2];

                    let bladeMidLeft = [p[0] + cos(a + (PI/2)) * glareBend, p[1] + cos(a + (PI/2)) * glareBend];
                    let bladeMidRight = [p[0] + cos(a + ((3*PI)/2)) * glareBend, p[1] + cos(a + ((3*PI)/2)) * glareBend];

                    let c = color(
                        sunLightCol.levels[0],
                        sunLightCol.levels[1],
                        sunLightCol.levels[2],
                        random(0.125, 0.25) * 255
                    );
                    fill(c);
                    noStroke();

                    beginShape();
                    vertex(...bladeStart);
                    vertex(...bladeMidLeft);
                    vertex(...bladeEnd);
                    vertex(...bladeMidRight);
                    endShape(CLOSE);

                    bladeMidLeft = [p[0] + cos(a + (PI/2)) * (glareBend/2), p[1] + cos(a + (PI/2)) * glareBend];
                    bladeMidRight = [p[0] + cos(a + ((3*PI)/2)) * (glareBend/2), p[1] + cos(a + ((3*PI)/2)) * glareBend];

                    beginShape();
                    vertex(...bladeStart);
                    vertex(...bladeMidLeft);
                    vertex(...bladeEnd);
                    vertex(...bladeMidRight);
                    endShape(CLOSE);


                }


            } else if (glareChoice < 1.01) {
                // n pointed star
                let pointCount = round(random(4, 9));
                pointCount = 5
                let pointLength = r * random(1, 1.5);
                let startingA = random() * TAU;
                for(let i = 0; i < pointCount; i++) {
                    let a = startingA + i * TAU/pointCount;
                    
                    let xOut = x + cos(a + TAU/pointCount) * random(0.8, 1.2)*pointLength;
                    let yOut = y + sin(a + TAU/pointCount) * random(0.8, 1.2)*  pointLength;

                    let pa = randPosOnCircle(x, y, r/5);
                    let pb = randPosOnCircle(x, y, r/5);

                    let c = color(
                        sunLightCol.levels[0],
                        sunLightCol.levels[1],
                        sunLightCol.levels[2],
                        random(0.25, 0.35) * 255
                    );
                    // sunLightCol;
                    // c.setAlpha(random(0.015, 0.05) * 255)
                    fill(c);
                    noStroke();
                    triangle(xOut, yOut, ...pa, ...pb);
                }

            }

        }

        // return
        noStroke();
        fill(sunLightCol);
        blurCircle(x, y, r * random(1, 1.5), round(random(8, 32)));

        fill(sunCol);
        
        // stroke(sunLightCol);
        // strokeWeight(width * 0.01);
        circle(x, y, r);
        noStroke();
       
        drawingContext.filter = 'blur(8px)';

        // flares
        let flareCount = random(0, 10);
        for(let i = 0; i < flareCount; i++) {
            let flareStart = randPosOnCircle(x, y, r/2);
            let flareAnchorA = randPosOnCircle(x, y, r/2*1.1);
            let flareAnchorB = randPosOnCircle(x, y, r/2*1.1);
            let flareEnd = randPosOnCircle(x, y, (r/2) * 1.4);

            let c = sunLightCol;
            c.setAlpha(random(0.75) * 255)
            stroke(c);
            noFill();
            strokeWeight(random(0.0025, 0.0075) * width);

            // Bezier
            bezier(...flareStart, ...flareAnchorA, ...flareAnchorB, ...flareEnd);

        }
        noStroke();
        drawingContext.filter = 'none';

        let darkSpotCount = random(3, 10);
        push();
        colorMode(HSB);
        let darkCol = p.r();
        darkCol = color(
            hue(darkCol),
            saturation(darkCol),
            random(0.05, 0.25) * 100
        );
        pop();
        
        for(let i = 0; i < darkSpotCount; i++) {
            let darkSpot = randPosOnCircle(x, y, r/2.2);
            let darkR = random(0.05, 0.15) * r;
            darkCol.setAlpha(random(0.25, 0.50) * 255);
            fill(darkCol);
            blurCircle(...darkSpot, darkR, 32);
        }

    };

    let planet = (x, y, r, col) => {
        noStroke();
        fill(col);
        circle(x, y, r);
    };

    let sunR = width * random(0.15, 0.35);
    let sunX = random(0.25, 0.75) * width;
    let sunY = random(0.25, 0.75) * height;

    for(let i = 0; i < planetCount; i++) {
        push();
        colorMode(RGB);

        depth = i/planetCount;

        if (i == sunIndex) {
            sun(sunX, sunY, sunR, sunCol);
            sunIndex = -1;
            i -= 1;
            continue;
        } 

        let x = random(0.05, 0.95) * width;
        let y = random(0.05, 0.95) * height;
        let r = width * random(0.025, 0.11) * lerp(0.1, 1.5, depth);
        let c = p.r();

        let lightMod = (x) => {
            return lerp(0, 0.5, constrain((-4 * ((x - 0.5) ** 2)) + 1, 0, 1));
        }

        let litCol = lerpColor(c, sunCol, lightMod(depth));

        planet(x, y, r, litCol);

        // angle between sun and planet
        let angle = atan2(y - sunY, x - sunX);
        //flip it
        // angle += PI;
        // get point on planet edge furthest from sun
        let edgeX = x + cos(angle) * r;
        let edgeY = y + sin(angle) * r;

        // adjust planet position to be barely moved away, in the opposite sun direction
        let sunDist = dist(x, y, sunX, sunY)/width;
        let moveAmount = lerp(0.01, 0.2, sunDist);

        let newPos = lerpPos([x, y], [edgeX, edgeY], moveAmount);

        // // get dist from new pos to edge point
        let edgeDist = dist(newPos[0], newPos[1], edgeX, edgeY);
        // // that's new R

        let newR = edgeDist * 0.95;

        let darkCol = lerpColor(c, color(0), lerp(0.30, 0.90, (1 - sunDist)));
        let transparentDarkCol = color(
            red(darkCol),
            green(darkCol),
            blue(darkCol),
        );

        if(i < sunIndex) {
            transparentDarkCol.setAlpha(random(0.1, 0.3) * 255);
        } else {
            transparentDarkCol.setAlpha(random(0.75, 1) * 255);
        }

        // console.log(...newPos, ...newPos, newR*2, darkCol, transparentDarkCol)


        // radialGradient(newPos[0], newPos[1], newR, newPos[0], newPos[1], newR, color('green'), transparentDarkCol);
        // // radialGradient(0, 1, 2, 3, 4, color('red'), color('blue'));
        // circle(...newPos, newR);

        // planet(newPos[0], newPos[1], newR, darkCol);
        fill(transparentDarkCol);
        blurCircle(newPos[0], newPos[1], newR, random([4, 8, 16]));

        pop();

        if(random() > 0.90) {
            // Has life. City lights on dark side
            let lightCount = random(25, 200);
            for(let i = 0; i < lightCount; i++) {

                let a = random(TAU);
                let r = sqrt(random())*newR/2;

                let cityX = newPos[0] + cos(a) * r;
                let cityY = newPos[1] + sin(a) * r;

                let n = map(noise(cityX/width * 2, cityY/height * 2), 0, 1, -PI, PI, true);
                
                // cityX += cos(a) * (newR/4);
                // cityY += sin(a) * (newR/4);

                let cityR = lerp(0.01, 0.03, n) * newR;

                let lightCol = lerpColor(litCol, color(255), random(0.5, 1));
                let darkDist = (dist(cityX, cityY, newPos[0], newPos[1]))/(newR/2);
                console.log(darkDist)

                lightCol = wobbleColRGB(lightCol);

                lightCol.setAlpha((1-darkDist) * 255);

                fill(lightCol);
                circle(cityX, cityY, cityR);
            }
        }

    }
    pop();

}

function radialGradient(sX, sY, sR, eX, eY, eR, colorS, colorE){
    // console.log(sX, sY, sR, eX, eY, eR, colorS, colorE)
    let gradient = drawingContext.createRadialGradient(
        sX, sY, sR, eX, eY, eR
    );
    gradient.addColorStop(0, colorS);
    gradient.addColorStop(1, colorE);
  
    drawingContext.fillStyle = gradient;
}

function waves() {

    let colA = p.r();
    let colB = p.r();

    let waveCount = random(6, 12);

    let waveAngle = random()*TAU;

    let hyp = sqrt(width ** 2 + height ** 2);

    let center = [width/2, height/2];
    let lineStart = [center[0] - cos(waveAngle) * hyp/2, center[1] - sin(waveAngle) * hyp/2];
    let lineEnd = [center[0] + cos(waveAngle) * hyp/2, center[1] + sin(waveAngle) * hyp/2];

    let offsetLeft = [cos(waveAngle + HALF_PI) * hyp/2, sin(waveAngle + HALF_PI) * hyp/2];
    let offsetRight = [cos(waveAngle - HALF_PI) * hyp/2, sin(waveAngle - HALF_PI) * hyp/2];

    let beginOffsetLeft = [lineStart[0] + offsetLeft[0], lineStart[1] + offsetLeft[1]];
    let beginOffsetRight = [lineStart[0] + offsetRight[0], lineStart[1] + offsetRight[1]];

    strokeWeight((hyp/waveCount) * 1.25);

    for(let i = 0; i < waveCount + 1; i++) {
        let t = 1 - (i/(waveCount)) + (1/waveCount * 0.5);

        let currCenter = lerpPos(lineStart, lineEnd, i/waveCount);

        let currOffLeft = [currCenter[0] + offsetLeft[0], currCenter[1] + offsetLeft[1]];
        let currOffRight = [currCenter[0] + offsetRight[0], currCenter[1] + offsetRight[1]];

        let currCol = lerpColor(colA, colB, t);
        stroke(currCol);


        beginShape();
        for(let j = 0; j < hyp; j++) {
            let jt = j/(hyp-1);
            let currPos = lerpPos(currOffLeft, currOffRight, jt);
            let nd = 2.0;
            let n = map(noise(currPos[0]/width * nd, currPos[1]/height * nd), 0.3, 0.7, 0, 1, true);
            let a = n*TAU;
            let r = width*0.02;
            let x = cos(a) * r;
            let y = sin(a) * r;
            vertex(currPos[0] + x, currPos[1] + y);
        }
        endShape();
 
        
        // line(...currOffLeft, ...currOffRight);

        // print(beginOffsetLeft, beginOffsetRight, currOffRight, currOffLeft);

    }
}

function flowers() {

    let flowerCount = random(8, 25);

    let flower = ((x, y, r) => {
        let petalCount = random(5, 12);

        let colPetal = p.r();
        let colCenter = p.r();

        let centerR = r * random(0.1, 0.3);
        let petalR = r - centerR;

        noStroke();

        fill(colCenter);
        circle(x, y, centerR);

        for(let i = 0; i < petalCount; i++) {
            let t = i/petalCount;
            let a = t * TAU;
            let xOff = cos(a) * petalR;
            let yOff = sin(a) * petalR;
            let xOff2 = cos(a + PI/petalCount) * petalR;
            let yOff2 = sin(a + PI/petalCount) * petalR;

            fill(colPetal);
            beginShape();
            vertex(x + xOff, y + yOff);
            vertex(x + xOff2, y + yOff2);
            vertex(x, y);
            endShape(CLOSE);
        }
    })

    for(let i = 0; i < flowerCount; i++) {
        let x = random(0.05, 0.95) * width;
        let y = random(0.05, 0.95) * height;
        let r = width * random(0.05, 0.1);

        flower(x, y, r);
    }

}

function clouds() {

    let cloudCount = random(2, 6);

    push();
    colorMode(HSB);
    noStroke();

    for(let i = 0; i < cloudCount; i++) {
        let x = random(0.1, 0.9) * width;
        let y = random(0.1, 0.9) * height;
        let r = width * random(0.1, 0.2);

        let col = p.r();

        let cloud = ((x, y, r, col) => {
            let cloudCount = random(5, 10);

            for(let i = 0; i < cloudCount; i++) {
                let t = i/cloudCount;
                let a = t * TAU;
                let xOff = cos(a) * r * random(-1.25, 1.25);
                let yOff = sin(a) * r * random(-1.25, 1.25);
                let rOff = r * random(0.5, 1.5);

                
                let currCol = color(
                    hue(col),
                    saturation(col) * random(0.85, 1.15),
                    brightness(col) * random(0.85, 1.15),
                );

                // console.log(col, currCol);

                fill(currCol);

                circle(x + xOff, y + yOff, rOff);
            }
        })

        cloud(x, y, r, col);
    }
    pop();

}

function imgIndex(img, x, y) {
    return 4 * (x + y * img.width);
}

function getColAtIndex(img, x, y) {
    let i = imgIndex(img, x, y);
    let pix = img.pixels;
    return color(
        pix[i],
        pix[i+1],
        pix[i+2],
        pix[i+3]
    );
}

function setColAtIndex(img, x, y, col) {
    let i = imgIndex(img, x, y);
    let pix = img.pixels;
    pix[i] = red(col);
    pix[i+1] = green(col);
    pix[i+2] = blue(col);
    pix[i+3] = alpha(col);
}

function makeRescaled(img, newWidth, newHeight) {
    let newImg = createGraphics(newWidth, newHeight);
    newImg.image(img, 0, 0, newImg.width, newImg.height);
    return newImg;
}

function closestStep(max, steps, value) {
    return round(steps * value / 255) * floor(255 / steps);
}

function closestCol(palette, col) {
    let minDist = Infinity;
    let closest = null;
    for(let pCol of palette) {
        let rDist = red(pCol) - red(col);
        let gDist = green(pCol) - green(col);
        let bDist = blue(pCol) - blue(col);
        let dist = sqrt(rDist ** 2 + gDist ** 2 + bDist ** 2);
        if(dist < minDist) {
            minDist = dist;
            closest = pCol;
        }
    }
    colorMode(RGB)
    return color(red(closest), green(closest), blue(closest));
}

function makeDithered(img, palette) {
    img.loadPixels();
    colorMode(RGB);

    for (let y = 0; y < img.height; y++) {
        for (let x = 0; x < img.width; x++) {
            let clr = getColAtIndex(img, x, y);
            let newClr = closestCol(palette, clr);
            // let oldR = red(clr);
            // let oldG = green(clr);
            // let oldB = blue(clr);
            // let newR = closestStep(255, steps, oldR);
            // let newG = closestStep(255, steps, oldG);
            // let newB = closestStep(255, steps, oldB);
    
            // let newClr = color(newR, newG, newB);
            setColAtIndex(img, x, y, newClr);

            print(newClr)
    
            let errR = red(clr) - red(newClr);
            let errG = green(clr) - green(newClr);
            let errB = blue(clr) - blue(newClr);
    
            distributeError(img, x, y, errR, errG, errB);
        }
    }
  
    img.updatePixels();
}

function distributeError(img, x, y, errR, errG, errB) {
    addError(img, 7 / 16.0, x + 1, y, errR, errG, errB);
    addError(img, 3 / 16.0, x - 1, y + 1, errR, errG, errB);
    addError(img, 5 / 16.0, x, y + 1, errR, errG, errB);
    addError(img, 1 / 16.0, x + 1, y + 1, errR, errG, errB);
}
  
function addError(img, factor, x, y, errR, errG, errB) {
    if (x < 0 || x >= img.width || y < 0 || y >= img.height) return;
    let clr = getColAtIndex(img, x, y);
    let r = red(clr);
    let g = green(clr);
    let b = blue(clr);
    clr.setRed(r + errR * factor);
    clr.setGreen(g + errG * factor);
    clr.setBlue(b + errB * factor);
  
    setColAtIndex(img, x, y, clr);
}

function dither(palette, newWidth, newHeight) {
    push();
    let ds = createGraphics(newWidth, newHeight);
    let currentCanvas = get();
    ds.image(currentCanvas, 0, 0, ds.width, ds.height);
    makeDithered(ds, palette);
    noSmooth();
    image(ds, 0, 0, width, height);
    pop();
}

function blurCircle(x, y, r, px=2) {
    drawingContext.filter = `blur(${px}px)`;
    circle(x, y, r);
    drawingContext.filter = 'none';
}