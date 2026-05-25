const HailShapes = {
    SPHERE: {
        name: '球形',
        dragCoefficient: 0.47,
        density: 900,
        
        getCrossSectionalArea(diameter) {
            return Math.PI * Math.pow(diameter / 2, 2);
        },
        
        getVolume(diameter) {
            return (4/3) * Math.PI * Math.pow(diameter / 2, 3);
        },
        
        getDiameterFromVolume(volume) {
            return 2 * Math.pow(3 * volume / (4 * Math.PI), 1/3);
        },
        
        getMass(diameter) {
            return this.getVolume(diameter) * this.density;
        },
        
        getDiameterFromMass(mass) {
            const volume = mass / this.density;
            return this.getDiameterFromVolume(volume);
        },
        
        draw(ctx, x, y, diameter, scale = 800) {
            const displaySize = Math.max(5, Math.min(45, diameter * scale));
            const glowGradient = ctx.createRadialGradient(x, y, 0, x, y, displaySize * 2);
            glowGradient.addColorStop(0, 'rgba(200, 200, 255, 0.5)');
            glowGradient.addColorStop(1, 'rgba(200, 200, 255, 0)');
            ctx.fillStyle = glowGradient;
            ctx.beginPath();
            ctx.arc(x, y, displaySize * 2, 0, Math.PI * 2);
            ctx.fill();
            
            const hailGradient = ctx.createRadialGradient(
                x - displaySize/3, y - displaySize/3, 0,
                x, y, displaySize
            );
            hailGradient.addColorStop(0, '#fff');
            hailGradient.addColorStop(0.5, '#e0e8f0');
            hailGradient.addColorStop(1, '#a0b0c0');
            ctx.fillStyle = hailGradient;
            ctx.beginPath();
            ctx.arc(x, y, displaySize, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
            ctx.beginPath();
            ctx.arc(x - displaySize/3, y - displaySize/3, displaySize/3, 0, Math.PI * 2);
            ctx.fill();
        }
    },
    
    ELLIPSOID: {
        name: '椭球形',
        dragCoefficient: 0.6,
        density: 900,
        aspectRatio: 0.7,
        
        getCrossSectionalArea(diameter) {
            const a = diameter / 2;
            const b = diameter / 2 * this.aspectRatio;
            return Math.PI * a * b;
        },
        
        getVolume(diameter) {
            const a = diameter / 2;
            const b = diameter / 2 * this.aspectRatio;
            const c = diameter / 2 * this.aspectRatio;
            return (4/3) * Math.PI * a * b * c;
        },
        
        getDiameterFromVolume(volume) {
            const a = Math.pow(3 * volume / (4 * Math.PI * this.aspectRatio * this.aspectRatio), 1/3);
            return 2 * a;
        },
        
        getMass(diameter) {
            return this.getVolume(diameter) * this.density;
        },
        
        getDiameterFromMass(mass) {
            const volume = mass / this.density;
            return this.getDiameterFromVolume(volume);
        },
        
        draw(ctx, x, y, diameter, scale = 800) {
            const displaySize = Math.max(5, Math.min(45, diameter * scale));
            const height = displaySize * this.aspectRatio;
            
            const glowGradient = ctx.createRadialGradient(x, y, 0, x, y, displaySize * 2);
            glowGradient.addColorStop(0, 'rgba(200, 200, 255, 0.5)');
            glowGradient.addColorStop(1, 'rgba(200, 200, 255, 0)');
            ctx.fillStyle = glowGradient;
            ctx.beginPath();
            ctx.ellipse(x, y, displaySize * 2, height * 2, 0, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = '#e0e8f0';
            ctx.beginPath();
            ctx.ellipse(x, y, displaySize, height, 0, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
            ctx.beginPath();
            ctx.ellipse(x - displaySize/3, y - height/3, displaySize/3, height/3, 0, 0, Math.PI * 2);
            ctx.fill();
        }
    },
    
    CONICAL: {
        name: '锥形',
        dragCoefficient: 0.75,
        density: 850,
        
        getCrossSectionalArea(diameter) {
            return Math.PI * Math.pow(diameter / 2, 2);
        },
        
        getVolume(diameter) {
            const r = diameter / 2;
            const h = diameter * 1.5;
            return (1/3) * Math.PI * r * r * h;
        },
        
        getDiameterFromVolume(volume) {
            const r = Math.pow(3 * volume / (1.5 * Math.PI), 1/3);
            return 2 * r;
        },
        
        getMass(diameter) {
            return this.getVolume(diameter) * this.density;
        },
        
        getDiameterFromMass(mass) {
            const volume = mass / this.density;
            return this.getDiameterFromVolume(volume);
        },
        
        draw(ctx, x, y, diameter, scale = 800) {
            const displaySize = Math.max(5, Math.min(45, diameter * scale));
            const height = displaySize * 1.5;
            
            ctx.fillStyle = 'rgba(200, 200, 255, 0.3)';
            ctx.beginPath();
            ctx.moveTo(x, y - height);
            ctx.lineTo(x - displaySize, y + height/2);
            ctx.lineTo(x + displaySize, y + height/2);
            ctx.closePath();
            ctx.fill();
            
            ctx.fillStyle = '#d0d8e8';
            ctx.beginPath();
            ctx.moveTo(x, y - height * 0.8);
            ctx.lineTo(x - displaySize * 0.8, y + height * 0.3);
            ctx.lineTo(x + displaySize * 0.8, y + height * 0.3);
            ctx.closePath();
            ctx.fill();
            
            ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
            ctx.beginPath();
            ctx.moveTo(x, y - height * 0.8);
            ctx.lineTo(x - displaySize * 0.3, y);
            ctx.lineTo(x, y - height * 0.3);
            ctx.closePath();
            ctx.fill();
        }
    },
    
    IRREGULAR: {
        name: '不规则形',
        dragCoefficient: 0.85,
        density: 800,
        
        getCrossSectionalArea(diameter) {
            return Math.PI * Math.pow(diameter / 2, 2) * 1.2;
        },
        
        getVolume(diameter) {
            return (4/3) * Math.PI * Math.pow(diameter / 2, 3) * 0.9;
        },
        
        getDiameterFromVolume(volume) {
            return 2 * Math.pow(3 * volume / (4 * Math.PI * 0.9), 1/3);
        },
        
        getMass(diameter) {
            return this.getVolume(diameter) * this.density;
        },
        
        getDiameterFromMass(mass) {
            const volume = mass / this.density;
            return this.getDiameterFromVolume(volume);
        },
        
        draw(ctx, x, y, diameter, scale = 800) {
            const displaySize = Math.max(5, Math.min(45, diameter * scale));
            
            ctx.fillStyle = 'rgba(180, 190, 220, 0.4)';
            ctx.beginPath();
            for (let i = 0; i < 8; i++) {
                const angle = (i / 8) * Math.PI * 2;
                const r = displaySize * (0.8 + Math.sin(i * 3) * 0.3);
                const px = x + Math.cos(angle) * r;
                const py = y + Math.sin(angle) * r;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
            
            ctx.fillStyle = '#c0c8d8';
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
                const angle = (i / 6) * Math.PI * 2 + 0.3;
                const r = displaySize * 0.6 * (0.9 + Math.sin(i * 2.5) * 0.2);
                const px = x + Math.cos(angle) * r;
                const py = y + Math.sin(angle) * r;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
        }
    }
};

const MicrophysicsModule = {
    calculateGrowth(hailState, cloudState, deltaTime, shapeStrategy) {
        const { height, velocity, diameter } = hailState;
        const { baseTemp, baseHeight, topHeight, remainingWater } = cloudState;
        
        const isInCloud = height >= baseHeight && height <= topHeight;
        if (!isInCloud || remainingWater <= 0) {
            return { massChange: 0, waterConsumed: 0 };
        }
        
        const tempAtHeight = baseTemp - (height - baseHeight) * 0.0065;
        if (tempAtHeight >= 0) {
            return { massChange: 0, waterConsumed: 0 };
        }
        
        const crossArea = shapeStrategy.getCrossSectionalArea(diameter);
        const sweepVolume = crossArea * Math.abs(velocity) * deltaTime;
        const waterMassCollected = sweepVolume * remainingWater * 0.1;
        
        return {
            massChange: waterMassCollected,
            waterConsumed: waterMassCollected * 1000
        };
    },
    
    calculateMelting(hailState, cloudState, deltaTime, shapeStrategy) {
        const { height, velocity, diameter } = hailState;
        const { baseTemp, baseHeight } = cloudState;
        
        if (height >= baseHeight || velocity <= 0) {
            return { massChange: 0 };
        }
        
        const tempAtHeight = 15 + (2000 - height) * 0.006;
        const baseTempEffect = (baseTemp + 20) / 20;
        const meltRate = tempAtHeight * baseTempEffect * Math.abs(velocity) * 0.0000015;
        
        const currentMass = shapeStrategy.getMass(diameter);
        const meltDiameter = Math.min(diameter, meltRate * deltaTime);
        const meltMass = currentMass - shapeStrategy.getMass(diameter - meltDiameter);
        
        return { massChange: -meltMass };
    }
};

const MotionModule = {
    SimulationMode: {
        NORMAL: 'NORMAL',
        FREE_FALL: 'FREE_FALL'
    },

    calculateForces(hailState, cloudState, shapeStrategy, mode = 'NORMAL') {
        const { height, velocity, mass } = hailState;
        const { updraftStrength, baseHeight, topHeight } = cloudState;
        const g = 9.81;
        const airDensity = 1.225 * Math.exp(-height / 8500);
        
        const crossArea = shapeStrategy.getCrossSectionalArea(hailState.diameter);
        const dragCoeff = shapeStrategy.dragCoefficient;
        
        const dragForce = 0.5 * airDensity * dragCoeff * crossArea * velocity * Math.abs(velocity);
        const gravityForce = mass * g;
        
        let updraftForce = 0;
        if (mode === this.SimulationMode.NORMAL && height >= baseHeight && height <= topHeight) {
            const midHeight = (baseHeight + topHeight) / 2;
            const heightFactor = 1 - Math.pow((height - midHeight) / (midHeight - baseHeight), 2);
            const updraftAtHeight = updraftStrength * Math.max(0, heightFactor);
            
            if (updraftAtHeight > 1) {
                const effectiveUpdraftAccel = updraftAtHeight * 0.3;
                updraftForce = effectiveUpdraftAccel * mass;
            }
        }
        
        return { dragForce, gravityForce, updraftForce };
    },
    
    updateMotion(hailState, forces, deltaTime) {
        const { dragForce, gravityForce, updraftForce } = forces;
        const netForce = gravityForce - dragForce - updraftForce;
        const acceleration = netForce / hailState.mass;
        
        let newVelocity = hailState.velocity + acceleration * deltaTime;
        newVelocity = Math.max(-50, Math.min(50, newVelocity));
        
        let newHeight = hailState.height - newVelocity * deltaTime;
        
        return { newVelocity, newHeight };
    },
    
    handleBoundaryConditions(hailState, cloudState) {
        const { height, velocity } = hailState;
        const { baseHeight, topHeight, updraftStrength } = cloudState;
        
        let newVelocity = velocity;
        let newHeight = height;
        let bounced = false;
        
        if (height > topHeight) {
            newHeight = topHeight;
            newVelocity = 3;
            bounced = true;
        }
        
        if (height <= baseHeight && velocity > 3 && updraftStrength > 2) {
            newVelocity = -Math.min(updraftStrength * 0.8, 35);
            bounced = true;
        }
        
        return { newVelocity, newHeight, bounced };
    }
};

class HailSimulation {
    constructor() {
        this.canvas = document.getElementById('simulationCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        this.isRunning = false;
        this.animationId = null;
        this.currentParamId = null;
        this.wasAboveBase = true;
        
        this.shape = HailShapes.SPHERE;
        this.simulationMode = MotionModule.SimulationMode.NORMAL;
        
        this.hail = {
            diameter: 0.001,
            mass: 0,
            height: 7000,
            velocity: -5,
            cycles: 0
        };
        this.hail.mass = this.shape.getMass(this.hail.diameter);
        
        this.cloud = {
            baseTemp: -10,
            updraftStrength: 15,
            supercooledWater: 3,
            baseHeight: 2000,
            topHeight: 10000,
            remainingWater: 3
        };

        this.simulationStats = {
            maxDiameter: 0.001,
            maxKineticEnergy: 0,
            minHeight: 7000
        };
        
        this.trajectory = [];
        this.initControls();
        this.initShapeSelector();
        this.initModeSelector();
        this.loadHistory();
        this.draw();
    }
    
    initShapeSelector() {
        const shapeSelector = document.getElementById('hailShape');
        if (!shapeSelector) {
            const controlPanel = document.querySelector('.control-panel');
            const shapeDiv = document.createElement('div');
            shapeDiv.className = 'control-group';
            shapeDiv.innerHTML = `
                <label>冰雹形状:</label>
                <select id="hailShape">
                    <option value="SPHERE">球形</option>
                    <option value="ELLIPSOID">椭球形</option>
                    <option value="CONICAL">锥形</option>
                    <option value="IRREGULAR">不规则形</option>
                </select>
            `;
            controlPanel.insertBefore(shapeDiv, controlPanel.children[3]);
            
            document.getElementById('hailShape').addEventListener('change', (e) => {
                this.shape = HailShapes[e.target.value];
                this.hail.mass = this.shape.getMass(this.hail.diameter);
                if (!this.isRunning) this.draw();
            });
        }
    }

    initModeSelector() {
        const modeSelector = document.getElementById('simulationMode');
        if (!modeSelector) {
            const controlPanel = document.querySelector('.control-panel');
            const modeDiv = document.createElement('div');
            modeDiv.className = 'control-group';
            modeDiv.innerHTML = `
                <label>模拟模式:</label>
                <select id="simulationMode">
                    <option value="NORMAL">正常模式</option>
                    <option value="FREE_FALL">自由落体</option>
                </select>
            `;
            controlPanel.insertBefore(modeDiv, controlPanel.children[4]);
            
            document.getElementById('simulationMode').addEventListener('change', (e) => {
                this.simulationMode = e.target.value;
                if (!this.isRunning) this.draw();
            });
        }
    }
    
    initControls() {
        const tempSlider = document.getElementById('cloudBaseTemp');
        const updraftSlider = document.getElementById('updraftStrength');
        const waterSlider = document.getElementById('supercooledWater');
        
        tempSlider.addEventListener('input', (e) => {
            this.cloud.baseTemp = parseFloat(e.target.value);
            document.getElementById('tempValue').textContent = this.cloud.baseTemp;
            if (!this.isRunning) this.draw();
        });
        
        updraftSlider.addEventListener('input', (e) => {
            this.cloud.updraftStrength = parseFloat(e.target.value);
            document.getElementById('updraftValue').textContent = this.cloud.updraftStrength;
            if (!this.isRunning) this.draw();
        });
        
        waterSlider.addEventListener('input', (e) => {
            this.cloud.supercooledWater = parseFloat(e.target.value);
            this.cloud.remainingWater = this.cloud.supercooledWater;
            document.getElementById('waterValue').textContent = this.cloud.supercooledWater;
            if (!this.isRunning) this.draw();
        });
        
        document.getElementById('startBtn').addEventListener('click', () => this.toggleSimulation());
        document.getElementById('resetBtn').addEventListener('click', () => this.reset());
        document.getElementById('saveBtn').addEventListener('click', () => this.saveData());
    }
    
    toggleSimulation() {
        if (this.isRunning) {
            this.stop();
            document.getElementById('startBtn').textContent = '继续模拟';
        } else {
            this.start();
            document.getElementById('startBtn').textContent = '暂停';
        }
    }
    
    start() {
        if (this.isRunning) return;
        this.isRunning = true;
        this.saveParameters();
        this.animate();
    }
    
    stop() {
        this.isRunning = false;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }
    
    reset() {
        this.stop();
        this.hail = {
            diameter: 0.001,
            height: 7000,
            velocity: 0,
            mass: 0,
            cycles: 0
        };
        this.hail.mass = this.shape.getMass(this.hail.diameter);
        this.wasAboveBase = true;
        this.cloud.remainingWater = this.cloud.supercooledWater;
        this.trajectory = [];
        this.currentParamId = null;
        this.simulationStats = {
            maxDiameter: 0.001,
            maxKineticEnergy: 0,
            minHeight: 7000
        };
        document.getElementById('startBtn').textContent = '开始模拟';
        this.updateDisplay();
        this.draw();
    }
    
    calculatePhysics(deltaTime) {
        const hailState = { ...this.hail };
        const cloudState = { ...this.cloud };
        
        if (this.simulationMode === MotionModule.SimulationMode.NORMAL) {
            const growthResult = MicrophysicsModule.calculateGrowth(hailState, cloudState, deltaTime, this.shape);
            const meltingResult = MicrophysicsModule.calculateMelting(hailState, cloudState, deltaTime, this.shape);
            
            const netMassChange = growthResult.massChange + meltingResult.massChange;
            this.hail.mass = Math.max(0.000001, this.hail.mass + netMassChange);
            this.hail.diameter = this.shape.getDiameterFromMass(this.hail.mass);
            this.hail.diameter = Math.min(0.05, this.hail.diameter);
            
            this.cloud.remainingWater = Math.max(0, this.cloud.remainingWater - growthResult.waterConsumed);
        }
        
        const forces = MotionModule.calculateForces(this.hail, this.cloud, this.shape, this.simulationMode);
        const motionResult = MotionModule.updateMotion(this.hail, forces, deltaTime);
        this.hail.velocity = motionResult.newVelocity;
        this.hail.height = motionResult.newHeight;
        
        if (this.simulationMode === MotionModule.SimulationMode.NORMAL) {
            const boundaryResult = MotionModule.handleBoundaryConditions(this.hail, this.cloud);
            if (boundaryResult.bounced) {
                this.hail.velocity = boundaryResult.newVelocity;
                this.hail.height = boundaryResult.newHeight;
            }
            
            if (this.hail.height < this.cloud.baseHeight && this.wasAboveBase && this.hail.velocity > 0 && this.cloud.updraftStrength > 2) {
                this.hail.cycles++;
            }
        }
        this.wasAboveBase = this.hail.height >= this.cloud.baseHeight;
        
        const kineticEnergy = 0.5 * this.hail.mass * this.hail.velocity * this.hail.velocity;

        this.simulationStats.maxDiameter = Math.max(this.simulationStats.maxDiameter, this.hail.diameter);
        this.simulationStats.maxKineticEnergy = Math.max(this.simulationStats.maxKineticEnergy, kineticEnergy);
        this.simulationStats.minHeight = Math.min(this.simulationStats.minHeight, this.hail.height);
        
        return { kineticEnergy };
    }
    
    async endSimulation(terminationReason, kineticEnergy) {
        this.stop();
        
        const totalSteps = this.trajectory.length;
        const totalTime = totalSteps * 0.1;

        const buttonTexts = {
            'melted': '已融化',
            'landed': '已落地',
            'maxSteps': '已停止'
        };
        document.getElementById('startBtn').textContent = buttonTexts[terminationReason] || '已结束';
        
        if (this.currentParamId) {
            try {
                await fetch(`/api/simulation_end/${this.currentParamId}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        termination_reason: terminationReason,
                        final_diameter: this.hail.diameter,
                        final_velocity: this.hail.velocity,
                        final_height: this.hail.height,
                        final_kinetic_energy: kineticEnergy,
                        total_steps: totalSteps,
                        total_time: totalTime,
                        max_diameter: this.simulationStats.maxDiameter,
                        max_kinetic_energy: this.simulationStats.maxKineticEnergy,
                        min_height: this.simulationStats.minHeight
                    })
                });
            } catch (error) {
                console.error('保存模拟结果失败:', error);
            }
        }
    }

    animate() {
        if (!this.isRunning) return;
        
        const deltaTime = 0.1;
        const { kineticEnergy } = this.calculatePhysics(deltaTime);
        
        const timestamp = this.trajectory.length * deltaTime;
        this.trajectory.push({
            diameter: this.hail.diameter,
            velocity: this.hail.velocity,
            height: this.hail.height,
            kinetic_energy: kineticEnergy,
            timestamp: timestamp
        });
        
        this.saveTrajectoryPoint(this.hail.diameter, this.hail.velocity, this.hail.height, kineticEnergy, timestamp);
        
        this.updateDisplay(kineticEnergy);
        this.draw();
        
        if (this.hail.diameter < 0.0002) {
            this.endSimulation('melted', kineticEnergy);
            return;
        }

        if (this.hail.height <= 0 && this.hail.velocity > 5) {
            this.endSimulation('landed', kineticEnergy);
            return;
        }
        
        this.animationId = requestAnimationFrame(() => this.animate());
    }
    
    draw() {
        const ctx = this.ctx;
        const canvas = this.canvas;
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        this.drawCloud();
        this.drawHail();
        this.drawScale();
    }
    
    drawCloud() {
        const ctx = this.ctx;
        const canvas = this.canvas;
        
        const baseY = canvas.height - 50;
        const cloudBaseY = baseY - (this.cloud.baseHeight / 12000) * canvas.height;
        const cloudTopY = baseY - (this.cloud.topHeight / 12000) * canvas.height;
        
        const gradient = ctx.createLinearGradient(canvas.width/2, cloudTopY, canvas.width/2, cloudBaseY);
        gradient.addColorStop(0, 'rgba(100, 100, 150, 0.3)');
        gradient.addColorStop(0.5, 'rgba(150, 150, 180, 0.5)');
        gradient.addColorStop(1, 'rgba(80, 80, 120, 0.4)');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.moveTo(100, cloudBaseY);
        
        for (let x = 100; x <= canvas.width - 100; x += 50) {
            const yOffset = Math.sin(x * 0.02) * 30;
            ctx.lineTo(x, cloudBaseY + yOffset);
        }
        
        for (let x = canvas.width - 100; x >= 100; x -= 50) {
            const progress = (x - 100) / (canvas.width - 200);
            const peakY = cloudTopY + Math.sin(progress * Math.PI) * 80;
            const yOffset = Math.sin(x * 0.015) * 20;
            ctx.lineTo(x, peakY + yOffset);
        }
        
        ctx.closePath();
        ctx.fill();
        
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        ctx.fillStyle = 'rgba(100, 150, 255, 0.1)';
        for (let i = 0; i < 50; i++) {
            const x = 150 + Math.random() * (canvas.width - 300);
            const y = cloudTopY + 50 + Math.random() * (cloudBaseY - cloudTopY - 100);
            const size = 2 + Math.random() * 4;
            ctx.beginPath();
            ctx.arc(x, y, size, 0, Math.PI * 2);
            ctx.fill();
        }
        
        ctx.fillStyle = '#fff';
        ctx.font = '12px Arial';
        ctx.fillText('云顶 ' + this.cloud.topHeight + 'm', 20, cloudTopY - 5);
        ctx.fillText('云底 ' + this.cloud.baseHeight + 'm', 20, cloudBaseY + 15);
        
        ctx.strokeStyle = 'rgba(255, 255, 0, 0.5)';
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(100, cloudBaseY);
        ctx.lineTo(canvas.width - 100, cloudBaseY);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(100, cloudTopY);
        ctx.lineTo(canvas.width - 100, cloudTopY);
        ctx.stroke();
        ctx.setLineDash([]);
    }
    
    drawHail() {
        const ctx = this.ctx;
        const canvas = this.canvas;
        
        const baseY = canvas.height - 50;
        const hailY = baseY - (this.hail.height / 12000) * canvas.height;
        const hailX = canvas.width / 2;
        
        this.shape.draw(ctx, hailX, hailY, this.hail.diameter);
        
        if (this.trajectory.length > 1) {
            ctx.strokeStyle = 'rgba(255, 200, 100, 0.6)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            
            const startIdx = Math.max(0, this.trajectory.length - 300);
            for (let i = startIdx; i < this.trajectory.length; i++) {
                const point = this.trajectory[i];
                const y = baseY - (point.height / 12000) * canvas.height;
                const x = canvas.width / 2 + (i - this.trajectory.length/2) * 0.4;
                
                if (i === startIdx) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y);
                }
            }
            ctx.stroke();
        }
        
        const arrowY = hailY + (this.hail.velocity > 0 ? 30 : -30);
        const arrowDir = this.hail.velocity > 0 ? 1 : -1;
        const displaySize = Math.max(5, Math.min(45, this.hail.diameter * 800));
        
        ctx.strokeStyle = '#ff6b6b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(hailX, hailY + arrowDir * displaySize);
        ctx.lineTo(hailX, arrowY);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(hailX - 8, arrowY - arrowDir * 10);
        ctx.lineTo(hailX, arrowY);
        ctx.lineTo(hailX + 8, arrowY - arrowDir * 10);
        ctx.stroke();
    }
    
    drawScale() {
        const ctx = this.ctx;
        const canvas = this.canvas;
        
        const modeText = this.simulationMode === 'FREE_FALL' ? '自由落体' : '正常模式';
        
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(canvas.width - 180, 10, 170, 140);
        
        ctx.fillStyle = '#fff';
        ctx.font = '11px Arial';
        ctx.fillText('高度标尺', canvas.width - 170, 25);
        ctx.fillText('形状: ' + this.shape.name, canvas.width - 170, 125);
        ctx.fillText('模式: ' + modeText, canvas.width - 170, 140);
        
        for (let i = 0; i <= 4; i++) {
            const height = i * 3000;
            ctx.fillText(height + 'm', canvas.width - 170, 45 + i * 22);
            
            ctx.fillStyle = '#4facfe';
            ctx.fillRect(canvas.width - 120, 40 + i * 22, 50, 4);
            ctx.fillStyle = '#fff';
        }
        
        ctx.fillStyle = 'rgba(80, 200, 120, 0.8)';
        ctx.fillRect(0, canvas.height - 50, canvas.width, 50);
        
        ctx.fillStyle = '#fff';
        ctx.font = '14px Arial';
        ctx.fillText('地面', canvas.width / 2 - 20, canvas.height - 20);
    }
    
    updateDisplay(kineticEnergy = 0) {
        document.getElementById('diameterDisplay').textContent = (this.hail.diameter * 1000).toFixed(1) + ' mm';
        document.getElementById('heightDisplay').textContent = Math.round(this.hail.height) + ' m';
        document.getElementById('velocityDisplay').textContent = Math.abs(this.hail.velocity).toFixed(1) + ' m/s';
        document.getElementById('energyDisplay').textContent = kineticEnergy.toFixed(2) + ' J';
        document.getElementById('cyclesDisplay').textContent = this.hail.cycles;
    }
    
    async saveParameters() {
        try {
            const shapeKey = Object.keys(HailShapes).find(key => HailShapes[key] === this.shape) || 'SPHERE';
            const response = await fetch('/api/parameters', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    cloud_base_temp: this.cloud.baseTemp,
                    updraft_strength: this.cloud.updraftStrength,
                    supercooled_water: this.cloud.supercooledWater,
                    hail_shape: shapeKey,
                    simulation_mode: this.simulationMode
                })
            });
            const data = await response.json();
            this.currentParamId = data.param_id;
        } catch (error) {
            console.error('保存参数失败:', error);
        }
    }
    
    async saveTrajectoryPoint(diameter, velocity, height, kineticEnergy, timestamp) {
        if (!this.currentParamId) return;
        
        try {
            await fetch(`/api/trajectory/${this.currentParamId}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ diameter, velocity, height, kinetic_energy: kineticEnergy, timestamp })
            });
        } catch (error) {
            console.error('保存轨迹失败:', error);
        }
    }
    
    async saveData() {
        if (!this.currentParamId) {
            await this.saveParameters();
        }
        alert('数据已保存到数据库！');
        this.loadHistory();
    }
    
    async loadHistory() {
        try {
            const response = await fetch('/api/parameters');
            const data = await response.json();
            
            const historyList = document.getElementById('historyList');
            historyList.innerHTML = '';
            
            data.forEach(item => {
                const div = document.createElement('div');
                div.className = 'history-item';
                div.innerHTML = `
                    <div>温度: ${item.cloud_base_temp}°C | 气流: ${item.updraft_strength}m/s | 水量: ${item.supercooled_water}g/m³</div>
                    <small>${new Date(item.created_at).toLocaleString()}</small>
                `;
                div.addEventListener('click', () => this.loadSimulation(item.id));
                historyList.appendChild(div);
            });
        } catch (error) {
            console.error('加载历史失败:', error);
        }
    }
    
    async loadSimulation(paramId) {
        try {
            const response = await fetch(`/api/trajectories/${paramId}`);
            const data = await response.json();
            
            if (data.length > 0) {
                this.stop();
                this.trajectory = data;
                const lastPoint = data[data.length - 1];
                this.hail = {
                    diameter: lastPoint.diameter,
                    height: lastPoint.height,
                    velocity: lastPoint.velocity,
                    mass: this.shape.getMass(lastPoint.diameter),
                    cycles: Math.floor(data.length / 100)
                };
                this.currentParamId = paramId;
                this.updateDisplay(lastPoint.kinetic_energy);
                this.draw();
            }
        } catch (error) {
            console.error('加载模拟失败:', error);
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new HailSimulation();
});