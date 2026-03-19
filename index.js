const fileInput = document.getElementById('map-upload');
const preview = document.getElementById('map-preview');
const canvas = document.getElementById('grid-canvas');
const placeholder = document.getElementById('placeholder');
const widthInput = document.getElementById('width-input');
const heightInput = document.getElementById('height-input');
const gridCheckbox = document.getElementById('render-grid');

const ctx = canvas.getContext('2d');

// Function to draw the grid
function drawGrid() {
    if (!gridCheckbox.checked || preview.src === "#") {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
    }

    const cellW = parseInt(widthInput.value) || 50; // Default to 50 if empty
    const cellH = parseInt(heightInput.value) || 50;

    canvas.width = preview.width;
    canvas.height = preview.height;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.beginPath();
    ctx.strokeStyle = "rgba(0, 0, 0, 0.3)"; // Subtle black grid
    ctx.lineWidth = 1;

    // Vertical lines
    for (let x = 0; x <= canvas.width; x += cellW) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
    }

    // Horizontal lines
    for (let y = 0; y <= canvas.height; y += cellH) {
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
    }

    ctx.stroke();
}

// Handle Image Upload
fileInput.addEventListener('change', function() {
    const file = this.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            preview.src = e.target.result;
            preview.onload = () => {
                preview.style.display = 'block';
                canvas.style.display = 'block';
                placeholder.style.display = 'none';
                drawGrid();
            };
        }
        reader.readAsDataURL(file);
    }
});

// Update grid live when settings change
[widthInput, heightInput, gridCheckbox].forEach(el => {
    el.addEventListener('input', drawGrid);
});
window.addEventListener('resize', drawGrid);

const exportBtn = document.getElementById('export-btn');

// Initialize Dynamic Terrain Colors
let TERRAIN_COLORS = [
    { char: 'W', colors: [[65, 105, 225], [0, 0, 139]] }, // Water + Deep Water mapped to W
    { char: 'P', colors: [[34, 139, 34]] },  // Plain
    { char: 'M', colors: [[139, 69, 19]] },  // Mountain
    { char: 'S', colors: [[238, 232, 170]] },// Sand
    { char: 'N', colors: [[255, 255, 255]] } // Snow
];

const charInput = document.getElementById('terrain-char');
const pipetteBtn = document.getElementById('pipette-btn');
const colorPreview = document.getElementById('color-preview');
const addTerrainBtn = document.getElementById('add-terrain-btn');
const terrainList = document.getElementById('terrain-list');

let isPipetteActive = false;
let pickedColor = [255, 255, 255]; // default

pipetteBtn.addEventListener('click', () => {
    isPipetteActive = !isPipetteActive;
    if (isPipetteActive) {
        pipetteBtn.classList.add('active');
        document.body.classList.add('pipette-mode');
    } else {
        pipetteBtn.classList.remove('active');
        document.body.classList.remove('pipette-mode');
    }
});

preview.addEventListener('click', (e) => {
    if (!isPipetteActive || preview.src === "#" || !preview.src) return;

    const rect = preview.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const offCanvas = document.createElement('canvas');
    offCanvas.width = preview.width;
    offCanvas.height = preview.height;
    const offCtx = offCanvas.getContext('2d');
    offCtx.drawImage(preview, 0, 0, offCanvas.width, offCanvas.height);
    
    const pixel = offCtx.getImageData(x, y, 1, 1).data;
    pickedColor = [pixel[0], pixel[1], pixel[2]];
    colorPreview.style.backgroundColor = `rgb(${pickedColor[0]}, ${pickedColor[1]}, ${pickedColor[2]})`;
    
    isPipetteActive = false;
    pipetteBtn.classList.remove('active');
    document.body.classList.remove('pipette-mode');
});

function renderTerrainList() {
    terrainList.innerHTML = '';
    TERRAIN_COLORS.forEach((t, charIndex) => {
        const li = document.createElement('li');
        li.className = 'terrain-item';
        li.style.flexDirection = 'column';
        li.style.alignItems = 'flex-start';
        
        const headerDiv = document.createElement('div');
        headerDiv.style.fontWeight = 'bold';
        headerDiv.style.marginBottom = '5px';
        headerDiv.textContent = `Char: ${t.char}`;
        li.appendChild(headerDiv);
        
        const colorsDiv = document.createElement('div');
        colorsDiv.style.display = 'flex';
        colorsDiv.style.flexWrap = 'wrap';
        colorsDiv.style.gap = '5px';
        
        t.colors.forEach((color, colorIndex) => {
            const colorContainer = document.createElement('div');
            colorContainer.style.display = 'inline-flex';
            colorContainer.style.alignItems = 'center';
            colorContainer.style.border = '1px solid #ddd';
            colorContainer.style.padding = '2px';
            colorContainer.style.borderRadius = '3px';
            
            const colorBox = document.createElement('span');
            colorBox.className = 'color-box';
            colorBox.style.backgroundColor = `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
            colorBox.style.marginRight = '4px';
            colorBox.style.marginBottom = '0';
            
            const deleteBtn = document.createElement('button');
            deleteBtn.textContent = 'x';
            deleteBtn.style.padding = '0 4px';
            deleteBtn.style.fontSize = '0.7rem';
            deleteBtn.addEventListener('click', () => {
                t.colors.splice(colorIndex, 1);
                // If no colors left, remove the whole char mapping
                if (t.colors.length === 0) {
                    TERRAIN_COLORS.splice(charIndex, 1);
                }
                renderTerrainList();
            });
            
            colorContainer.appendChild(colorBox);
            colorContainer.appendChild(deleteBtn);
            colorsDiv.appendChild(colorContainer);
        });
        
        li.appendChild(colorsDiv);
        terrainList.appendChild(li);
    });
}

addTerrainBtn.addEventListener('click', () => {
    const char = charInput.value.trim().toUpperCase();
    if (!char || char.length !== 1) {
        alert("Please enter a single character.");
        return;
    }
    
    const existingIndex = TERRAIN_COLORS.findIndex(t => t.char === char);
    if (existingIndex !== -1) {
        TERRAIN_COLORS[existingIndex].colors.push([...pickedColor]);
    } else {
        TERRAIN_COLORS.push({ char: char, colors: [[...pickedColor]] });
    }
    
    charInput.value = '';
    renderTerrainList();
});

renderTerrainList();

function colorDistance(c1, c2) {
    return Math.sqrt(
        Math.pow(c1[0] - c2[0], 2) +
        Math.pow(c1[1] - c2[1], 2) +
        Math.pow(c1[2] - c2[2], 2)
    );
}

function getClosestTerrainChar(r, g, b) {
    let minDistance = Infinity;
    let closestChar = 'U';
    const c1 = [r, g, b];
    
    for (const terrain of TERRAIN_COLORS) {
        for (const color of terrain.colors) {
            const dist = colorDistance(c1, color);
            if (dist < minDistance) {
                minDistance = dist;
                closestChar = terrain.char;
            }
        }
    }
    return closestChar;
}

exportBtn.addEventListener('click', () => {
    if (preview.src === "#" || !preview.src) {
        alert("Please upload a map first.");
        return;
    }

    const cellW = parseInt(widthInput.value) || 50;
    const cellH = parseInt(heightInput.value) || 50;

    // Create canvas to read pixels matching the display size
    const offCanvas = document.createElement('canvas');
    offCanvas.width = preview.width;
    offCanvas.height = preview.height;
    const offCtx = offCanvas.getContext('2d');
    
    // Draw the image
    offCtx.drawImage(preview, 0, 0, offCanvas.width, offCanvas.height);

    const cols = Math.floor(offCanvas.width / cellW);
    const rows = Math.floor(offCanvas.height / cellH);

    let txtContent = "";

    for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
            const x = col * cellW;
            const y = row * cellH;
            
            // Read pixels for the current cell
            const imageData = offCtx.getImageData(x, y, cellW, cellH).data;
            let sumR = 0, sumG = 0, sumB = 0;
            let pixelCount = 0;

            for (let i = 0; i < imageData.length; i += 4) {
                sumR += imageData[i];
                sumG += imageData[i+1];
                sumB += imageData[i+2];
                // Ignore alpha channel for average
                pixelCount++;
            }

            const avgR = sumR / pixelCount;
            const avgG = sumG / pixelCount;
            const avgB = sumB / pixelCount;

            const char = getClosestTerrainChar(avgR, avgG, avgB);
            txtContent += char;
        }
        txtContent += "\n";
    }

    // Trigger download
    const blob = new Blob([txtContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'terrain_map.txt';
    a.click();
    URL.revokeObjectURL(url);
});