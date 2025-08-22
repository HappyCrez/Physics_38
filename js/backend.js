const length = document.getElementById('length');

const AMPERS = 0.3;
const SOLENOID_RADIUS = 0.013;
const SOLENOID_LEN = 0.34;
const SETTINGS_COEF = 11;

const linear = document.getElementById('linear');
const linearCtx = linear.getContext('2d');

const LINEAR_LEN_CM = 40; // linear length in centemeters  
const LINEAR_WIDTH = 400;
const LINEAR_HEIGHT = 30;
const THUMB_WIDTH = 35;
const LINEAR_DISTANCE_BETWEEN_VALUES = LINEAR_WIDTH/(LINEAR_LEN_CM+LINEAR_LEN_CM/10);

const RIGHT_THUMB_BOUND = LINEAR_WIDTH - LINEAR_HEIGHT;
let isClicked = false;
let clickPointX = 0, clickPointY = 0;
let dx, x = 0;

const WIRE_OFFSET = 0;
let wireAB = WIRE_OFFSET;

const galvanometer = document.getElementById('galvanometer');
const galvanometerCtx = galvanometer.getContext('2d');

const GALVANOMETER_WIDTH = 600;
const GALVANOMETER_HEIGHT = 60;
const CENTER_X = GALVANOMETER_WIDTH/2;

const turnBtn = document.getElementById('turnBtn');
let isTurnOn = false;

const ANGLE_OFFSET = 0.265;
let galvanometerValue = 0;
let currentSpeed = 0;
let maxSpeed = 0.01;
let acceleration = 0;

// Arrow animation
const ANIMATE_DURATION = 1000; // Time in ms
let timeStart;

function setup() {
    linear.width = LINEAR_WIDTH;
    linear.height = LINEAR_HEIGHT;

    galvanometer.width = GALVANOMETER_WIDTH;
    galvanometer.height = GALVANOMETER_HEIGHT;

    updateGalvanometer(0);
    updateLinear();
    updateWireLen(wireAB);
    calculateGalvanometerValue(wireAB);
}
setup();

turnBtn.addEventListener('click', (event) => {
    if (isTurnOn) turnOn();
    else turnOff();
    calculateGalvanometerValue(wireAB);
    animate();
});

function turnOn() {
    isTurnOn = false;
    turnBtn.innerHTML = 'Замкнуть цепь';
    turnBtn.classList.remove('btn-danger');
    turnBtn.classList.add('btn-success');
}

function turnOff() {
    isTurnOn = true;
    turnBtn.innerHTML = 'Разомкнуть цепь';
    turnBtn.classList.add('btn-danger');
    turnBtn.classList.remove('btn-success');
}

function disableControls() {
    turnBtn.disabled = true;
    turnBtn.innerHTML = 'Подождите';
}

function enableControls() {
    turnBtn.disabled = false;
    if (isTurnOn) {
        turnOff();
    }
    else {
        turnOn();
    }
}

function calcuteVolts(ampers, wireResist) {
    return ampers * wireResist;
}

function updateGalvanometer(value) {
    galvanometerCtx.beginPath();
    galvanometerCtx.fillStyle = 'white';
    galvanometerCtx.rect(0, 0, GALVANOMETER_WIDTH, GALVANOMETER_HEIGHT);
    galvanometerCtx.fill();
    galvanometerCtx.closePath();
    
    galvanometerCtx.beginPath();
    galvanometerCtx.fillStyle = 'black';
    galvanometerCtx.rect(1, 1, GALVANOMETER_WIDTH-1, GALVANOMETER_HEIGHT-1);

    const DASHES_CNT = 25
    const DASHES_COEF = (CENTER_X-10)/DASHES_CNT;
    let correctOffset;
    for (let i = -DASHES_CNT; i <= DASHES_CNT; i++) {
        galvanometerCtx.moveTo(CENTER_X+i*DASHES_COEF,10);
        galvanometerCtx.lineTo(CENTER_X+i*DASHES_COEF,GALVANOMETER_HEIGHT-15);
        
        // Draw only multiple values (0, 5, 10, 15, etc)
        if (i%5 != 0) continue;
        
        if (i <= -10) correctOffset = -5;
        else if (i < 0) correctOffset = -2;
        else if (i >= 10) correctOffset = -6;
        else correctOffset = -2;
        galvanometerCtx.fillText(Math.abs(i),CENTER_X+i*DASHES_COEF+correctOffset,GALVANOMETER_HEIGHT-5);
    }
    galvanometerCtx.stroke();
    galvanometerCtx.closePath();
    
    galvanometerCtx.beginPath();
    galvanometerCtx.fillStyle = 'red';
    galvanometerCtx.rect(CENTER_X+value*DASHES_COEF-2,10,5,GALVANOMETER_HEIGHT-25);
    galvanometerCtx.fill();
    galvanometerCtx.closePath();
}

function updateWireLen(len) {
    length.innerHTML = len + ' м';
}

function updateLinear() {
    // clear rectangle
    linearCtx.beginPath();
    linearCtx.fillStyle = 'white';
    linearCtx.rect(0, 0, LINEAR_WIDTH, LINEAR_HEIGHT);
    linearCtx.fill();
    linearCtx.closePath();
    
    // thumb move
    linearCtx.beginPath();
    linearCtx.fillStyle = 'black';
    for (let i = 5; i <= LINEAR_LEN_CM; i += 5)
        linearCtx.fillText(i.toString(), i*LINEAR_DISTANCE_BETWEEN_VALUES, LINEAR_HEIGHT / 2 + 5);
    linearCtx.rect(x, 0, THUMB_WIDTH, LINEAR_HEIGHT);
    linearCtx.fill();

    // Up and down bounds 
    linearCtx.moveTo(0, 0);
    linearCtx.lineTo(LINEAR_WIDTH, 0);
    linearCtx.moveTo(0, LINEAR_HEIGHT);
    linearCtx.lineTo(LINEAR_WIDTH, LINEAR_HEIGHT);
    linearCtx.stroke();
    linearCtx.closePath();
}

linear.onmousedown = function (event) {
    isClicked = true;
    clickPointX = event.clientX;
    clickPointY = event.clientY;
}

document.onmousemove = function (event) {
    if (!isClicked) return;
    x = (event.pageX - linear.offsetLeft - THUMB_WIDTH/2);

    // check bounds 
    if (x < 0) x = 0;
    if (x > RIGHT_THUMB_BOUND) x = RIGHT_THUMB_BOUND; 
    wireAB = ((x/(LINEAR_WIDTH-THUMB_WIDTH) + WIRE_OFFSET) * (LINEAR_LEN_CM/100)).toFixed(2);
 
    updateWireLen(wireAB);
    updateLinear();
}

document.onmouseup = function(event) {
    if (!isClicked) return;
    isClicked = false;
}

function calculateGalvanometerValue(wireAB) {
    if (wireAB >= SOLENOID_LEN || wireAB <= 0) galvanometerValue = 0;
    else {
        let coef1 = Math.cos(Math.PI-Math.tan(SOLENOID_RADIUS/wireAB));
        let coef2 = Math.cos(Math.tan(SOLENOID_RADIUS/(SOLENOID_LEN-wireAB)));
        galvanometerValue = SETTINGS_COEF*(coef2-coef1);

        // If electricity turn off -> then electricity in solenoid will have negative sign
        if (!isTurnOn) galvanometerValue = -galvanometerValue;
    }
}

function animate() {
    timeStart = performance.now();
    disableControls();
    window.requestAnimationFrame(animateArrow);
}

function animateArrow(timestamp) {
    let timeFraction = (timestamp - timeStart) / ANIMATE_DURATION;
    let progress = timing(timeFraction);
    if (progress >= 0) {
        if (!isTurnOn) progress = -progress;
        updateGalvanometer(progress);
    }
    if (timeFraction < 1) {
        window.requestAnimationFrame(animateArrow);
    }
    else {
        updateGalvanometer(0);
        enableControls();
    }
}

function timing(timeFraction) {
    const ANIMATION_HALF = (ANIMATE_DURATION/1000)/2; // Convert to seconds and get half
    let galvanometerMax = Math.abs(galvanometerValue); 
    let a = galvanometerMax/(ANIMATION_HALF*ANIMATION_HALF*ANIMATION_HALF*ANIMATION_HALF);
    let x_4 = (timeFraction-ANIMATION_HALF) * (timeFraction-ANIMATION_HALF) * (timeFraction-ANIMATION_HALF) * (timeFraction-ANIMATION_HALF);
    return -a * x_4 + galvanometerMax;
}

// Debug
function test() {
    tableFormat = "x, см;n, дел\n";
    let wireLen = 0.01;
    for (let i = 1; i < 36; ++i) {
        calculateGalvanometerValue(wireLen);
        wireLen += 0.01;
        tableFormat += i.toString() + ";" + Math.abs(galvanometerValue).toFixed(0).toString() + "\n";
    }
    console.log(tableFormat);
}
test();