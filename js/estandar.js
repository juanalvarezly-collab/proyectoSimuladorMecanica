(function() {
            const canvas = document.getElementById('canvasParticles');
            const ctx = canvas.getContext('2d');

            // Parámetros físicos
            let velocidad = 2.5;
            let aceleracion = 1.2;
            let radio = 3.0;
            let friccion = 0;
            let energia = 0.5 * 1.0 * velocidad * velocidad;
            let fuerzaCentripeta = 1.0 * velocidad * velocidad / radio;
            let colisiones = 0;
            let masa = 1.0;
            
            let angulo = 0;
            let animando = true;
            let velocidadMax = 20.0;
            let frameId = null;
            
            let efectoExplosion = 0;
            let particulasExplosion = [];
            let sparkles = [];
            let tiempoUltimoFrame = performance.now();
            
            let targetAngle = Math.PI / 2;
            
            // Elementos DOM
            const velocidadSpan = document.getElementById('velocidadVal');
            const energiaSpan = document.getElementById('energiaVal');
            const centripetaSpan = document.getElementById('centripetaVal');
            const colisionesSpan = document.getElementById('colisionesVal');
            const aceleracionSlider = document.getElementById('aceleracion');
            const aceleracionSpan = document.getElementById('acelVal');
            const radioSlider = document.getElementById('radio');
            const radioSpan = document.getElementById('radioVal');
            const friccionSlider = document.getElementById('friccion');
            const friccionSpan = document.getElementById('friccionVal');
            const btnColision = document.getElementById('btnColision');
            const btnReset = document.getElementById('btnReset');
            const explosionOverlay = document.getElementById('explosionOverlay');

            class ExplosionParticle {
                constructor(x, y, vx, vy, color) {
                    this.x = x; this.y = y; this.vx = vx; this.vy = vy;
                    this.life = 1.0; this.color = color; this.size = Math.random() * 4 + 2;
                }
                update(dt) {
                    this.x += this.vx * dt;
                    this.y += this.vy * dt;
                    this.vy += 500 * dt;
                    this.life -= dt * 2.5;
                    return this.life > 0;
                }
                draw(ctx, cameraX, cameraY) {
                    ctx.save();
                    ctx.globalAlpha = this.life;
                    ctx.beginPath();
                    ctx.arc(this.x - cameraX, this.y - cameraY, this.size * this.life, 0, Math.PI * 2);
                    ctx.fillStyle = this.color;
                    ctx.fill();
                    ctx.beginPath();
                    ctx.arc(this.x - cameraX, this.y - cameraY, this.size * this.life * 0.5, 0, Math.PI * 2);
                    ctx.fillStyle = 'rgba(255,255,200,' + this.life + ')';
                    ctx.fill();
                    ctx.restore();
                }
            }

            class Sparkle {
                constructor(angle, radius) {
                    this.angle = angle; this.radius = radius;
                    this.life = 1.0; this.size = Math.random() * 3 + 1;
                }
                update(dt) {
                    this.life -= dt * 3;
                    return this.life > 0;
                }
            }

            function actualizarFisica(deltaTime) {
                const dt = Math.min(deltaTime, 0.033);
                velocidad += (aceleracion - friccion * velocidad) * dt;
                if (velocidad > velocidadMax) velocidad = velocidadMax;
                if (velocidad < 0.5) velocidad = 0.5;
                
                energia = 0.5 * masa * velocidad * velocidad;
                fuerzaCentripeta = masa * velocidad * velocidad / radio;
                
                const velocidadAngular = velocidad / radio;
                angulo += velocidadAngular * dt;
                if (angulo >= Math.PI * 2) angulo -= Math.PI * 2;
                if (angulo < 0) angulo += Math.PI * 2;
                
                velocidadSpan.textContent = velocidad.toFixed(2) + " m/s";
                energiaSpan.textContent = energia.toFixed(2) + " J";
                centripetaSpan.textContent = fuerzaCentripeta.toFixed(2) + " N";
                colisionesSpan.textContent = colisiones;
                
                if (Math.random() < 0.3 && velocidad > 3) {
                    sparkles.push(new Sparkle(angulo + (Math.random() - 0.5) * 0.5, radio));
                }
                sparkles = sparkles.filter(s => s.update(dt));
            }

            function crearExplosion(x, y, intensidad) {
                const numParticulas = Math.min(80, 30 + Math.floor(intensidad * 3));
                const colores = ['#ff4400', '#ff6600', '#ff8800', '#ffaa44', '#ffcc66', '#ffffff'];
                for (let i = 0; i < numParticulas; i++) {
                    const angle = Math.random() * Math.PI * 2;
                    const speed = (Math.random() * 200 + 100) * (intensidad * 0.5 + 0.5);
                    const vx = Math.cos(angle) * speed;
                    const vy = Math.sin(angle) * speed;
                    const color = colores[Math.floor(Math.random() * colores.length)];
                    particulasExplosion.push(new ExplosionParticle(x, y, vx, vy, color));
                }
                
                const shockwave = document.createElement('div');
                shockwave.style.position = 'fixed';
                shockwave.style.top = y + 'px';
                shockwave.style.left = x + 'px';
                shockwave.style.width = '0';
                shockwave.style.height = '0';
                shockwave.style.borderRadius = '50%';
                shockwave.style.background = 'radial-gradient(circle, rgba(255,100,0,0.8), rgba(255,255,255,0))';
                shockwave.style.transform = 'translate(-50%, -50%)';
                shockwave.style.pointerEvents = 'none';
                shockwave.style.zIndex = '99';
                shockwave.style.animation = 'shockwaveAnim 0.6s ease-out forwards';
                document.body.appendChild(shockwave);
                setTimeout(() => shockwave.remove(), 600);
            }

            function simularColision() {
                const canvasRect = canvas.getBoundingClientRect();
                const centerX = canvas.width / 2;
                const centerY = canvas.height / 2;
                const radioPx = Math.min(canvas.width, canvas.height) * 0.35;
                const targetX = centerX + Math.cos(targetAngle) * radioPx;
                const targetY = centerY + Math.sin(targetAngle) * radioPx;
                
                const diferenciaAngular = Math.abs(angulo - targetAngle);
                const cercaDelObjetivo = diferenciaAngular < 0.25 || diferenciaAngular > (2 * Math.PI - 0.25);
                const intensidad = Math.min(1.5, energia / 100);
                
                if (cercaDelObjetivo) {
                    colisiones++;
                    colisionesSpan.textContent = colisiones;
                    crearExplosion(targetX, targetY, intensidad);
                    
                    const flash = document.createElement('div');
                    flash.style.position = 'fixed';
                    flash.style.top = '0';
                    flash.style.left = '0';
                    flash.style.width = '100%';
                    flash.style.height = '100%';
                    flash.style.backgroundColor = `rgba(255, ${100 + intensidad * 100}, 50, ${0.3 + intensidad * 0.3})`;
                    flash.style.pointerEvents = 'none';
                    flash.style.zIndex = '98';
                    document.body.appendChild(flash);
                    setTimeout(() => flash.remove(), 200);
                    
                    velocidad *= 0.7;
                    if (velocidad < 1.0) velocidad = 1.0;
                    efectoExplosion = 1.0;
                } else {
                    crearExplosion(targetX, targetY, 0.3);
                }
            }

            function reiniciarSimulacion() {
                velocidad = 2.5;
                angulo = 0;
                colisiones = 0;
                aceleracion = parseFloat(aceleracionSlider.value);
                radio = parseFloat(radioSlider.value);
                friccion = parseFloat(friccionSlider.value);
                particulasExplosion = [];
                sparkles = [];
                actualizarFisica(0);
            }

            function dibujarAcelerador() {
                if (!ctx) return;
                const w = canvas.width, h = canvas.height;
                const centerX = w/2, centerY = h/2;
                const radioPx = Math.min(w, h) * 0.35;
                
                ctx.fillStyle = 'rgba(5, 5, 20, 0.2)';
                ctx.fillRect(0, 0, w, h);
                ctx.fillStyle = '#050510';
                ctx.fillRect(0, 0, w, h);
                
                for (let i = 0; i < 100; i++) {
                    if (Math.random() < 0.05) {
                        ctx.fillStyle = `rgba(255,255,200,${Math.random() * 0.5})`;
                        ctx.fillRect(Math.random() * w, Math.random() * h, 1, 1);
                    }
                }
                
                const gradRing = ctx.createLinearGradient(centerX - radioPx, centerY, centerX + radioPx, centerY);
                gradRing.addColorStop(0, '#00aaff');
                gradRing.addColorStop(0.5, '#00ffff');
                gradRing.addColorStop(1, '#00aaff');
                
                ctx.shadowBlur = 15;
                ctx.shadowColor = 'cyan';
                ctx.beginPath();
                ctx.arc(centerX, centerY, radioPx, 0, Math.PI * 2);
                ctx.strokeStyle = gradRing;
                ctx.lineWidth = 5;
                ctx.stroke();
                
                ctx.beginPath();
                ctx.arc(centerX, centerY, radioPx - 5, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(0, 200, 255, 0.5)';
                ctx.lineWidth = 2;
                ctx.stroke();
                
                ctx.beginPath();
                ctx.arc(centerX, centerY, radioPx + 5, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(0, 255, 255, 0.3)';
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.shadowBlur = 0;
                
                for (let i = 0; i < 24; i++) {
                    const angleLine = (i / 24) * Math.PI * 2;
                    const x1 = centerX + Math.cos(angleLine) * (radioPx - 12);
                    const y1 = centerY + Math.sin(angleLine) * (radioPx - 12);
                    const x2 = centerX + Math.cos(angleLine) * (radioPx + 12);
                    const y2 = centerY + Math.sin(angleLine) * (radioPx + 12);
                    ctx.beginPath();
                    ctx.moveTo(x1, y1);
                    ctx.lineTo(x2, y2);
                    ctx.strokeStyle = `rgba(0, 255, 255, ${0.1 + Math.sin(Date.now() * 0.003 + i) * 0.05})`;
                    ctx.lineWidth = 1;
                    ctx.stroke();
                }
                
                const targetX = centerX + Math.cos(targetAngle) * radioPx;
                const targetY = centerY + Math.sin(targetAngle) * radioPx;
                const pulse = Math.sin(Date.now() * 0.008) * 0.3 + 0.7;
                
                ctx.shadowBlur = 10;
                ctx.shadowColor = '#ff6600';
                ctx.beginPath();
                ctx.arc(targetX, targetY, 14 * pulse, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(255, 70, 0, ${0.5 + pulse * 0.3})`;
                ctx.fill();
                ctx.beginPath();
                ctx.arc(targetX, targetY, 8, 0, Math.PI * 2);
                ctx.fillStyle = '#ff4400';
                ctx.fill();
                ctx.beginPath();
                ctx.arc(targetX, targetY, 4, 0, Math.PI * 2);
                ctx.fillStyle = '#ffcc44';
                ctx.fill();
                
                ctx.font = 'bold 12px monospace';
                ctx.fillStyle = '#ffaa66';
                ctx.fillText('🎯 BLANCO', targetX - 28, targetY - 16);
                
                const particleX = centerX + Math.cos(angulo) * radioPx;
                const particleY = centerY + Math.sin(angulo) * radioPx;
                const velocidadAngular = velocidad / radio;
                
                for (let i = 1; i <= 5; i++) {
                    const trailAngle = angulo - (velocidadAngular * 0.05 * i);
                    const trailX = centerX + Math.cos(trailAngle) * radioPx;
                    const trailY = centerY + Math.sin(trailAngle) * radioPx;
                    ctx.beginPath();
                    ctx.arc(trailX, trailY, 6 - i, 0, Math.PI * 2);
                    ctx.fillStyle = `rgba(255, 150, 50, ${0.3 - i * 0.05})`;
                    ctx.fill();
                }
                
                ctx.shadowBlur = 15;
                ctx.shadowColor = '#ffaa44';
                ctx.beginPath();
                ctx.arc(particleX, particleY, 10 + Math.sin(Date.now() * 0.02) * 2, 0, Math.PI * 2);
                const gradParticle = ctx.createRadialGradient(particleX - 3, particleY - 3, 2, particleX, particleY, 12);
                gradParticle.addColorStop(0, '#ffffaa');
                gradParticle.addColorStop(1, '#ff8844');
                ctx.fillStyle = gradParticle;
                ctx.fill();
                ctx.beginPath();
                ctx.arc(particleX, particleY, 5, 0, Math.PI * 2);
                ctx.fillStyle = '#ffffff';
                ctx.fill();
                ctx.shadowBlur = 0;
                
                sparkles.forEach(spark => {
                    const sparkX = centerX + Math.cos(spark.angle) * (radioPx + (Math.random() - 0.5) * 10);
                    const sparkY = centerY + Math.sin(spark.angle) * (radioPx + (Math.random() - 0.5) * 10);
                    ctx.beginPath();
                    ctx.arc(sparkX, sparkY, spark.size * spark.life, 0, Math.PI * 2);
                    ctx.fillStyle = `rgba(255, 200, 50, ${spark.life})`;
                    ctx.fill();
                });
                
                const energyPercent = Math.min(1, energia / 200);
                ctx.fillStyle = '#333';
                ctx.fillRect(centerX - 60, centerY - radioPx - 30, 120, 10);
                const gradEnergy = ctx.createLinearGradient(centerX - 60, centerY - radioPx - 30, centerX + 60, centerY - radioPx - 30);
                gradEnergy.addColorStop(0, '#44ff44');
                gradEnergy.addColorStop(1, '#ffaa44');
                ctx.fillStyle = gradEnergy;
                ctx.fillRect(centerX - 60, centerY - radioPx - 30, 120 * energyPercent, 10);
                ctx.fillStyle = '#fff';
                ctx.font = '10px monospace';
                ctx.fillText('ENERGÍA', centerX - 30, centerY - radioPx - 33);
                
                ctx.font = 'bold 14px monospace';
                ctx.fillStyle = '#44ffaa';
                ctx.fillText(`${velocidad.toFixed(1)} m/s`, centerX - 40, centerY - radioPx - 45);
                ctx.font = '12px monospace';
                ctx.fillStyle = '#ffaa44';
                ctx.fillText(`Ec = ${energia.toFixed(0)} J`, centerX - 35, centerY + radioPx + 25);
                ctx.fillStyle = '#ff8888';
                ctx.fillText(`Fc = ${fuerzaCentripeta.toFixed(0)} N`, centerX - 35, centerY + radioPx + 42);
                
                if (efectoExplosion > 0) {
                    efectoExplosion -= 0.05;
                    ctx.beginPath();
                    ctx.arc(targetX, targetY, 25 + (1 - efectoExplosion) * 20, 0, Math.PI * 2);
                    ctx.fillStyle = `rgba(255, 100, 0, ${efectoExplosion * 0.6})`;
                    ctx.fill();
                }
            }
            
            function dibujarExplosiones() {
                particulasExplosion = particulasExplosion.filter(p => p.update(0.016));
                particulasExplosion.forEach(p => p.draw(ctx, 0, 0));
            }
            
            let lastTimeAnim = performance.now();
            function animate(currentTime) {
                if (!animando) return;
                let delta = Math.min(0.033, (currentTime - lastTimeAnim) / 1000);
                if (delta > 0.001) {
                    actualizarFisica(delta);
                    lastTimeAnim = currentTime;
                }
                particulasExplosion = particulasExplosion.filter(p => p.update(delta));
                
                const container = document.querySelector('.canvas-container');
                if (canvas.width !== container.clientWidth || canvas.height !== container.clientHeight) {
                    canvas.width = container.clientWidth;
                    canvas.height = container.clientHeight;
                }
                
                dibujarAcelerador();
                dibujarExplosiones();
                frameId = requestAnimationFrame(animate);
            }
            
            function initEvents() {
                aceleracionSlider.addEventListener('input', (e) => {
                    aceleracion = parseFloat(e.target.value);
                    aceleracionSpan.textContent = aceleracion.toFixed(1);
                });
                radioSlider.addEventListener('input', (e) => {
                    radio = parseFloat(e.target.value);
                    radioSpan.textContent = radio.toFixed(1);
                });
                friccionSlider.addEventListener('input', (e) => {
                    friccion = parseFloat(e.target.value);
                    friccionSpan.textContent = friccion.toFixed(2);
                });
                btnColision.addEventListener('click', simularColision);
                btnReset.addEventListener('click', reiniciarSimulacion);
            }
            
            function init() {
                initEvents();
                const container = document.querySelector('.canvas-container');
                canvas.width = container.clientWidth;
                canvas.height = container.clientHeight;
                lastTimeAnim = performance.now();
                animando = true;
                frameId = requestAnimationFrame(animate);
                window.addEventListener('resize', () => {
                    canvas.width = container.clientWidth;
                    canvas.height = container.clientHeight;
                });
                
                const style = document.createElement('style');
                style.textContent = `
                    @keyframes shockwaveAnim {
                        0% { width: 0px; height: 0px; opacity: 1; }
                        100% { width: 300px; height: 300px; opacity: 0; }
                    }
                `;
                document.head.appendChild(style);
                console.log("🚀 Simulador de Acelerador de Partículas Iniciado");
            }
            
            init();
        })();