const sqlite3 = require('sqlite3').verbose();

console.log('='.repeat(60));
console.log('🌨️  冰雹模拟 - Bug修复验证测试');
console.log('='.repeat(60));
console.log('');

function runSimulation(params, maxSteps = 5000) {
    let hail = {
        diameter: 0.001,
        height: 7000,
        velocity: 0,
        mass: 0,
        cycles: 0
    };

    const cloud = {
        baseTemp: params.cloud_base_temp,
        updraftStrength: params.updraft_strength,
        supercooledWater: params.supercooled_water,
        baseHeight: 2000,
        topHeight: 10000,
        remainingWater: params.supercooled_water
    };

    const trajectory = [];
    const deltaTime = 0.1;
    let wasAboveBase = true;

    for (let step = 0; step < maxSteps; step++) {
        hail.mass = (4/3) * Math.PI * Math.pow(hail.diameter/2, 3) * 900;

        const g = 9.81;
        const airDensity = 1.225 * Math.exp(-hail.height / 8500);
        const dragCoeff = 0.47;
        const crossArea = Math.PI * Math.pow(hail.diameter/2, 2);

        const dragForce = 0.5 * airDensity * dragCoeff * crossArea * hail.velocity * Math.abs(hail.velocity);
        const gravityForce = hail.mass * g;

        let netForce = gravityForce - dragForce;

        let updraftAtHeight = 0;
        if (hail.height >= cloud.baseHeight && hail.height <= cloud.topHeight) {
            const midHeight = (cloud.baseHeight + cloud.topHeight) / 2;
            const heightFactor = 1 - Math.pow((hail.height - midHeight) / (midHeight - cloud.baseHeight), 2);
            updraftAtHeight = cloud.updraftStrength * Math.max(0, heightFactor);
        }

        if (updraftAtHeight > 1) {
            const effectiveUpdraftAccel = updraftAtHeight * 0.3;
            netForce -= effectiveUpdraftAccel * hail.mass;
        }

        const acceleration = netForce / hail.mass;
        hail.velocity += acceleration * deltaTime;

        hail.velocity = Math.max(-50, Math.min(50, hail.velocity));

        hail.height -= hail.velocity * deltaTime;

        const isInCloud = hail.height >= cloud.baseHeight && hail.height <= cloud.topHeight;
        if (isInCloud && cloud.remainingWater > 0) {
            const tempAtHeight = cloud.baseTemp - (hail.height - cloud.baseHeight) * 0.0065;
            
            if (tempAtHeight < 0) {
                const tempFactor = Math.abs(tempAtHeight) / 15;
                const waterFactor = cloud.remainingWater / 5;
                const growthRate = tempFactor * waterFactor * Math.abs(hail.velocity) * 0.0000008;
                
                const diameterIncrease = growthRate * deltaTime;
                hail.diameter += diameterIncrease;
                hail.diameter = Math.min(0.05, hail.diameter);
                
                const volumeIncrease = (4/3) * Math.PI * (Math.pow(hail.diameter/2, 3) - Math.pow((hail.diameter - diameterIncrease)/2, 3));
                const waterConsumed = volumeIncrease * 900 / 1000;
                cloud.remainingWater = Math.max(0, cloud.remainingWater - waterConsumed);
            }
        }

        if (hail.height < cloud.baseHeight && hail.velocity > 0) {
            const tempAtHeight = 15 + (2000 - hail.height) * 0.006;
            const baseTempEffect = (cloud.baseTemp + 20) / 20;
            const meltRate = tempAtHeight * baseTempEffect * Math.abs(hail.velocity) * 0.0000015;
            hail.diameter = Math.max(0.0001, hail.diameter - meltRate * deltaTime);
        }

        if (hail.height < cloud.baseHeight && wasAboveBase && hail.velocity > 0) {
            hail.cycles++;
        }
        wasAboveBase = hail.height >= cloud.baseHeight;

        if (hail.height <= cloud.baseHeight && hail.velocity > 3 && cloud.updraftStrength > 1) {
            hail.velocity = -Math.min(cloud.updraftStrength * 0.8, 35);
        }

        if (hail.height > cloud.topHeight) {
            hail.height = cloud.topHeight;
            hail.velocity = 3;
        }

        const kineticEnergy = 0.5 * hail.mass * hail.velocity * hail.velocity;

        trajectory.push({
            diameter: hail.diameter,
            velocity: hail.velocity,
            height: hail.height,
            kinetic_energy: kineticEnergy,
            timestamp: step * deltaTime,
            cycles: hail.cycles,
            remainingWater: cloud.remainingWater
        });

        if (hail.diameter < 0.0002) {
            return { trajectory, finalHail: hail, termination: 'melted' };
        }

        if (hail.height <= 0 && hail.velocity > 5) {
            return { trajectory, finalHail: hail, termination: 'landed' };
        }
    }

    return { trajectory, finalHail: hail, termination: 'maxSteps' };
}

async function test1_ZeroUpdraft() {
    console.log('🔍 Bug1验证: 上升气流=0时冰雹应自由下落');
    console.log('-'.repeat(60));
    
    const params = {
        cloud_base_temp: -10,
        updraft_strength: 0,
        supercooled_water: 3
    };
    
    const { trajectory, finalHail, termination } = runSimulation(params, 2000);
    
    let alwaysFalling = true;
    for (const point of trajectory) {
        if (point.velocity < -1) {
            alwaysFalling = false;
            break;
        }
    }
    
    const avgVelocity = trajectory.reduce((sum, p) => sum + p.velocity, 0) / trajectory.length;
    const landed = termination === 'landed';
    
    console.log(`  模拟步数: ${trajectory.length}`);
    console.log(`  终止原因: ${termination}`);
    console.log(`  最终高度: ${finalHail.height.toFixed(1)} m`);
    console.log(`  平均下落速度: ${avgVelocity.toFixed(2)} m/s (正值向下)`);
    console.log(`  始终下落(无反弹): ${alwaysFalling ? '✅' : '❌'}`);
    console.log(`  成功落地: ${landed ? '✅' : '❌'}`);
    
    const passed = alwaysFalling && landed;
    console.log(`  结果: ${passed ? '✅ Bug1修复成功 - 零气流时冰雹自由下落' : '❌ Bug1仍存在问题'}`);
    console.log('');
    
    return passed;
}

async function test2_WaterDepletion() {
    console.log('🔍 Bug2验证: 过冷却水耗尽后冰雹应停止增长');
    console.log('-'.repeat(60));
    
    const params = {
        cloud_base_temp: -10,
        updraft_strength: 15,
        supercooled_water: 0.1
    };
    
    const { trajectory, finalHail, termination } = runSimulation(params, 5000);
    
    let waterDepleted = false;
    let depletionStep = -1;
    let diameterAtDepletion = 0;
    let maxDiameterAfter = 0;
    
    for (let i = 0; i < trajectory.length; i++) {
        if (trajectory[i].remainingWater <= 0.001 && !waterDepleted) {
            waterDepleted = true;
            depletionStep = i;
            diameterAtDepletion = trajectory[i].diameter;
        }
        if (waterDepleted) {
            maxDiameterAfter = Math.max(maxDiameterAfter, trajectory[i].diameter);
        }
    }
    
    const growthAfterDepletion = maxDiameterAfter - diameterAtDepletion;
    const negligibleGrowth = growthAfterDepletion < 0.0001;
    
    console.log(`  初始水量: ${params.supercooled_water} g/m³`);
    console.log(`  耗尽步数: ${depletionStep >= 0 ? depletionStep : '未耗尽'}`);
    console.log(`  耗尽时直径: ${(diameterAtDepletion * 1000).toFixed(3)} mm`);
    console.log(`  耗尽后最大直径: ${(maxDiameterAfter * 1000).toFixed(3)} mm`);
    console.log(`  耗尽后增长量: ${(growthAfterDepletion * 1000).toFixed(4)} mm`);
    console.log(`  增长可忽略: ${negligibleGrowth ? '✅' : '❌'}`);
    console.log(`  水是否耗尽: ${waterDepleted ? '✅' : '❌'}`);
    
    const passed = waterDepleted && negligibleGrowth;
    console.log(`  结果: ${passed ? '✅ Bug2修复成功 - 水量耗尽后冰雹停止增长' : '❌ Bug2仍存在问题'}`);
    console.log('');
    
    return passed;
}

async function test3_MeltTermination() {
    console.log('🔍 Bug3验证: 冰雹融化消失后轨迹应终止');
    console.log('-'.repeat(60));
    
    const params = {
        cloud_base_temp: 5,
        updraft_strength: 0,
        supercooled_water: 0.01
    };
    
    const { trajectory, finalHail, termination } = runSimulation(params, 10000);
    
    const melted = termination === 'melted';
    const finalDiameter = finalHail.diameter;
    
    console.log(`  云底温度: ${params.cloud_base_temp}°C (高温促进融化)`);
    console.log(`  模拟步数: ${trajectory.length}`);
    console.log(`  终止原因: ${termination}`);
    console.log(`  最终直径: ${(finalDiameter * 1000).toFixed(4)} mm`);
    console.log(`  最终高度: ${finalHail.height.toFixed(1)} m`);
    console.log(`  因融化终止: ${melted ? '✅' : '❌'}`);
    
    let invalidPointsAfterMelt = 0;
    for (let i = trajectory.length - 10; i < trajectory.length; i++) {
        if (i >= 0 && trajectory[i].height < 0) {
            invalidPointsAfterMelt++;
        }
    }
    
    console.log(`  轨迹末端无效点: ${invalidPointsAfterMelt}`);
    
    const passed = melted && invalidPointsAfterMelt === 0;
    console.log(`  结果: ${passed ? '✅ Bug3修复成功 - 冰雹融化后轨迹正确终止' : '❌ Bug3仍存在问题'}`);
    console.log('');
    
    return passed;
}

async function runAllTests() {
    const results = [];
    
    results.push(await test1_ZeroUpdraft());
    results.push(await test2_WaterDepletion());
    results.push(await test3_MeltTermination());
    
    console.log('='.repeat(60));
    console.log('📋 测试结果汇总');
    console.log('='.repeat(60));
    console.log(`  Bug1 (零气流不下落): ${results[0] ? '✅ 修复' : '❌ 待修复'}`);
    console.log(`  Bug2 (水耗尽仍增长): ${results[1] ? '✅ 修复' : '❌ 待修复'}`);
    console.log(`  Bug3 (融化不终止): ${results[2] ? '✅ 修复' : '❌ 待修复'}`);
    console.log('');
    
    const passed = results.filter(r => r).length;
    console.log(`  总计: ${passed}/${results.length} 个Bug已修复`);
    console.log('='.repeat(60));
}

runAllTests().catch(console.error);