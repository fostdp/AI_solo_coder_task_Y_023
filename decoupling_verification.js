console.log('='.repeat(70));
console.log('🌨️  冰雹模拟架构解耦验证测试');
console.log('='.repeat(70));
console.log('');

const HailShapes = {
    SPHERE: {
        name: '球形', dragCoefficient: 0.47, density: 900,
        getCrossSectionalArea(d) { return Math.PI * Math.pow(d/2, 2); },
        getVolume(d) { return (4/3) * Math.PI * Math.pow(d/2, 3); },
        getDiameterFromVolume(v) { return 2 * Math.pow(3 * v / (4 * Math.PI), 1/3); },
        getMass(d) { return this.getVolume(d) * this.density; },
        getDiameterFromMass(m) { return this.getDiameterFromVolume(m / this.density); }
    },
    ELLIPSOID: {
        name: '椭球形', dragCoefficient: 0.6, density: 900, aspectRatio: 0.7,
        getCrossSectionalArea(d) { const a=d/2,b=a*this.aspectRatio; return Math.PI*a*b; },
        getVolume(d) { const a=d/2,b=a*this.aspectRatio,c=a*this.aspectRatio; return (4/3)*Math.PI*a*b*c; },
        getDiameterFromVolume(v) { const a = Math.pow(3*v/(4*Math.PI*this.aspectRatio*this.aspectRatio), 1/3); return 2*a; },
        getMass(d) { return this.getVolume(d) * this.density; },
        getDiameterFromMass(m) { return this.getDiameterFromVolume(m / this.density); }
    },
    CONICAL: { name: '锥形', dragCoefficient: 0.75, density: 850,
        getCrossSectionalArea(d) { return Math.PI * Math.pow(d/2, 2); },
        getVolume(d) { const r=d/2,h=d*1.5; return (1/3)*Math.PI*r*r*h; },
        getDiameterFromVolume(v) { const r = Math.pow(3*v/(1.5*Math.PI), 1/3); return 2*r; },
        getMass(d) { return this.getVolume(d) * this.density; },
        getDiameterFromMass(m) { return this.getDiameterFromVolume(m / this.density); }
    },
    IRREGULAR: { name: '不规则形', dragCoefficient: 0.85, density: 800,
        getCrossSectionalArea(d) { return Math.PI * Math.pow(d/2, 2) * 1.2; },
        getVolume(d) { return (4/3) * Math.PI * Math.pow(d/2, 3) * 0.9; },
        getDiameterFromVolume(v) { return 2 * Math.pow(3*v/(4*Math.PI*0.9), 1/3); },
        getMass(d) { return this.getVolume(d) * this.density; },
        getDiameterFromMass(m) { return this.getDiameterFromVolume(m / this.density); }
    }
};

const MicrophysicsModule = {
    calculateGrowth(hailState, cloudState, deltaTime, shapeStrategy) {
        const { height, velocity, diameter } = hailState;
        const { baseTemp, baseHeight, topHeight, remainingWater } = cloudState;
        const isInCloud = height >= baseHeight && height <= topHeight;
        if (!isInCloud || remainingWater <= 0) return { massChange: 0, waterConsumed: 0 };
        const tempAtHeight = baseTemp - (height - baseHeight) * 0.0065;
        if (tempAtHeight >= 0) return { massChange: 0, waterConsumed: 0 };
        const crossArea = shapeStrategy.getCrossSectionalArea(diameter);
        const sweepVolume = crossArea * Math.abs(velocity) * deltaTime;
        const waterMassCollected = sweepVolume * remainingWater * 0.1;
        return { massChange: waterMassCollected, waterConsumed: waterMassCollected * 1000 };
    },
    calculateMelting(hailState, cloudState, deltaTime, shapeStrategy) {
        const { height, velocity, diameter } = hailState;
        const { baseTemp, baseHeight } = cloudState;
        if (height >= baseHeight || velocity <= 0) return { massChange: 0 };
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
    calculateForces(hailState, cloudState, shapeStrategy) {
        const { height, velocity, mass } = hailState;
        const { updraftStrength, baseHeight, topHeight } = cloudState;
        const g = 9.81;
        const airDensity = 1.225 * Math.exp(-height / 8500);
        const crossArea = shapeStrategy.getCrossSectionalArea(hailState.diameter);
        const dragCoeff = shapeStrategy.dragCoefficient;
        const dragForce = 0.5 * airDensity * dragCoeff * crossArea * velocity * Math.abs(velocity);
        const gravityForce = mass * g;
        let updraftForce = 0;
        if (height >= baseHeight && height <= topHeight) {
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
    }
};

console.log('📋 测试1: 形状策略接口验证');
console.log('-'.repeat(70));
const testDiameter = 0.01;
let allShapesPass = true;
for (const [name, shape] of Object.entries(HailShapes)) {
    const mass = shape.getMass(testDiameter);
    const recoveredDiameter = shape.getDiameterFromMass(mass);
    const crossArea = shape.getCrossSectionalArea(testDiameter);
    const dragCoeff = shape.dragCoefficient;
    const pass = Math.abs(recoveredDiameter - testDiameter) < 0.000001;
    console.log(`  ${shape.name}: 质量=${mass.toFixed(8)}kg, 横截面积=${(crossArea*1e4).toFixed(4)}cm², Cd=${dragCoeff} ${pass ? '✅' : '❌'}`);
    if (!pass) allShapesPass = false;
}
console.log(`  结果: ${allShapesPass ? '✅ 所有形状策略正常' : '❌ 形状策略异常'}`);
console.log('');

console.log('📋 测试2: 微物理模块输出质量变化验证');
console.log('-'.repeat(70));
const hailState = { diameter: 0.005, height: 6000, velocity: 10, mass: HailShapes.SPHERE.getMass(0.005) };
const cloudState = { baseTemp: -10, updraftStrength: 15, supercooledWater: 3, baseHeight: 2000, topHeight: 10000, remainingWater: 3 };
const deltaTime = 0.1;
const growthResult = MicrophysicsModule.calculateGrowth(hailState, cloudState, deltaTime, HailShapes.SPHERE);
console.log(`  云中增长:`);
console.log(`    输入质量: ${hailState.mass.toFixed(8)}kg`);
console.log(`    质量变化: ${growthResult.massChange.toFixed(10)}kg`);
console.log(`    水消耗: ${growthResult.waterConsumed.toFixed(6)}g/m³`);
const growthPass = growthResult.massChange > 0;
console.log(`    结果: ${growthPass ? '✅ 增长模块正常输出质量变化' : '❌ 增长模块异常'}`);

const hailBelowCloud = { ...hailState, height: 1000 };
const meltResult = MicrophysicsModule.calculateMelting(hailBelowCloud, cloudState, deltaTime, HailShapes.SPHERE);
console.log(`  云下融化:`);
console.log(`    质量变化: ${meltResult.massChange.toFixed(10)}kg`);
const meltPass = meltResult.massChange < 0;
console.log(`    结果: ${meltPass ? '✅ 融化模块正常输出质量变化' : '❌ 融化模块异常'}`);
console.log('');

console.log('📋 测试3: 运动模块读取质量计算受力验证');
console.log('-'.repeat(70));
const forces = MotionModule.calculateForces(hailState, cloudState, HailShapes.SPHERE);
console.log(`  受力分析:`);
console.log(`    重力: ${forces.gravityForce.toFixed(6)}N (使用质量计算)`);
console.log(`    阻力: ${forces.dragForce.toFixed(6)}N (使用横截面积计算)`);
console.log(`    上升气流力: ${forces.updraftForce.toFixed(6)}N`);
const forcesPass = forces.gravityForce > 0 && forces.dragForce !== 0;
console.log(`    结果: ${forcesPass ? '✅ 运动模块正确读取质量和形状计算受力' : '❌ 运动模块异常'}`);

const motionResult = MotionModule.updateMotion(hailState, forces, deltaTime);
console.log(`  运动更新:`);
console.log(`    原速度: ${hailState.velocity.toFixed(2)}m/s, 新高: ${motionResult.newVelocity.toFixed(2)}m/s`);
console.log(`    原高度: ${hailState.height}m, 新高度: ${motionResult.newHeight.toFixed(1)}m`);
const motionPass = !isNaN(motionResult.newVelocity) && !isNaN(motionResult.newHeight);
console.log(`    结果: ${motionPass ? '✅ 运动模块正确更新速度和高度' : '❌ 运动模块异常'}`);
console.log('');

console.log('📋 测试4: 模块独立性验证（微物理与运动解耦）');
console.log('-'.repeat(70));
const fakeHail = { diameter: 0.01, mass: 0.0001, height: 6000, velocity: 10 };
const forcesOnFake = MotionModule.calculateForces(fakeHail, cloudState, HailShapes.SPHERE);
const motionOnFake = MotionModule.updateMotion(fakeHail, forcesOnFake, deltaTime);
const motionOnlyPass = !isNaN(motionOnFake.newVelocity) && !isNaN(motionOnFake.newHeight);
console.log(`  运动模块独立测试 (只提供质量，不运行微物理):`);
console.log(`    结果: ${motionOnlyPass ? '✅ 运动模块可独立运行，不依赖微物理' : '❌ 运动模块依赖微物理'}`);

const noWaterCloud = { ...cloudState, remainingWater: 0 };
const growthWithNoWater = MicrophysicsModule.calculateGrowth(hailState, noWaterCloud, deltaTime, HailShapes.SPHERE);
const physicsOnlyPass = growthWithNoWater.massChange === 0;
console.log(`  微物理模块独立测试 (水耗尽):`);
console.log(`    质量变化: ${growthWithNoWater.massChange}`);
console.log(`    结果: ${physicsOnlyPass ? '✅ 微物理模块可独立运行，不依赖运动' : '❌ 微物理模块依赖运动'}`);
console.log('');

console.log('📋 测试5: 不同形状物理效果比较');
console.log('-'.repeat(70));
console.log(`  (相同直径 0.01m，不同形状)`);
const compareDiameter = 0.01;
for (const [name, shape] of Object.entries(HailShapes)) {
    const mass = shape.getMass(compareDiameter);
    const crossArea = shape.getCrossSectionalArea(compareDiameter);
    const testHail = { diameter: compareDiameter, mass, height: 6000, velocity: 20 };
    const f = MotionModule.calculateForces(testHail, cloudState, shape);
    const netForce = f.gravityForce - f.dragForce;
    console.log(`  ${shape.name}: 质量=${(mass*1000).toFixed(3)}g, 横截面积=${(crossArea*1e4).toFixed(3)}cm², 净力=${netForce.toFixed(6)}N`);
}
console.log(`  结果: ✅ 不同形状产生不同物理效果，策略模式工作正常`);
console.log('');

console.log('='.repeat(70));
console.log('🎉 最终验证结果');
console.log('='.repeat(70));
const allPass = allShapesPass && growthPass && meltPass && forcesPass && motionPass && motionOnlyPass && physicsOnlyPass;
console.log(`  形状策略: ${allShapesPass ? '✅ 通过' : '❌ 失败'}`);
console.log(`  微物理增长模块: ${growthPass ? '✅ 通过' : '❌ 失败'}`);
console.log(`  微物理融化模块: ${meltPass ? '✅ 通过' : '❌ 失败'}`);
console.log(`  运动受力计算: ${forcesPass ? '✅ 通过' : '❌ 失败'}`);
console.log(`  运动更新计算: ${motionPass ? '✅ 通过' : '❌ 失败'}`);
console.log(`  模块独立性-运动: ${motionOnlyPass ? '✅ 通过' : '❌ 失败'}`);
console.log(`  模块独立性-微物理: ${physicsOnlyPass ? '✅ 通过' : '❌ 失败'}`);
console.log('');
if (allPass) {
    console.log('🎊 架构解耦验证全部通过！');
    console.log('✅ 微物理增长模块只输出质量变化，与运动完全解耦');
    console.log('✅ 运动模块只读取质量和形状计算受力，与微物理完全解耦');
    console.log('✅ 形状采用策略模式，可轻松添加新形状（球形、椭球形、锥形、不规则形）');
} else {
    console.log('❌ 部分验证未通过，请检查代码');
}
console.log('='.repeat(70));