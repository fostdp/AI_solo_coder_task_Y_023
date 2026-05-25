function testPhysics() {
    let hail = { diameter: 0.001, height: 7000, velocity: 0, mass: 0 };
    const deltaTime = 0.1;
    
    console.log('Step | Height | Velocity | NetForce | Accel');
    console.log('-----|--------|----------|----------|------');
    
    for (let step = 0; step < 20; step++) {
        hail.mass = (4/3) * Math.PI * Math.pow(hail.diameter/2, 3) * 900;
        
        const g = 9.81;
        const airDensity = 1.225 * Math.exp(-hail.height / 8500);
        const dragCoeff = 0.47;
        const crossArea = Math.PI * Math.pow(hail.diameter/2, 2);
        
        const dragForce = 0.5 * airDensity * dragCoeff * crossArea * hail.velocity * Math.abs(hail.velocity);
        const gravityForce = hail.mass * g;
        let netForce = gravityForce - dragForce;
        
        const acceleration = netForce / hail.mass;
        hail.velocity += acceleration * deltaTime;
        hail.height -= hail.velocity * deltaTime;
        
        if (step % 1 === 0) {
            console.log(`${step.toString().padStart(4)} | ${hail.height.toFixed(1).padStart(6)} | ${hail.velocity.toFixed(3).padStart(8)} | ${netForce.toFixed(4).padStart(8)} | ${acceleration.toFixed(2)}`);
        }
    }
}
testPhysics();