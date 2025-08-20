document.addEventListener('DOMContentLoaded', () => {
    const palavraSecretaContainer = document.getElementById('palavra-secreta');
    const letrasErradasContainer = document.getElementById('letras-erradas').querySelector('p');
    const tentativasContainer = document.getElementById('tentativas').querySelector('p');
    const forcaImg = document.getElementById('forca-img');
    const inputLetra = document.getElementById('input-letra');
    const btnAdivinhar = document.getElementById('btn-adivinhar');
    const mensagemContainer = document.getElementById('mensagem');
    const btnReiniciar = document.getElementById('btn-reiniciar');
    const forcaContainer = document.getElementById('forca-container');

    // Efeitos sonoros simulados com Web Audio API
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    
    function playSound(frequency, duration, type = 'sine') {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = frequency;
        oscillator.type = type;
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration);
    }

    // Efeitos visuais
    function createParticles(element, color = '#667eea') {
        const rect = element.getBoundingClientRect();
        const particles = [];
        
        for (let i = 0; i < 15; i++) {
            const particle = document.createElement('div');
            particle.style.cssText = `
                position: fixed;
                width: 6px;
                height: 6px;
                background: ${color};
                border-radius: 50%;
                pointer-events: none;
                z-index: 1000;
                left: ${rect.left + rect.width / 2}px;
                top: ${rect.top + rect.height / 2}px;
                animation: particle-explosion 0.8s ease-out forwards;
            `;
            
            const angle = (i / 15) * Math.PI * 2;
            const distance = 50 + Math.random() * 50;
            const x = Math.cos(angle) * distance;
            const y = Math.sin(angle) * distance;
            
            particle.style.setProperty('--x', x + 'px');
            particle.style.setProperty('--y', y + 'px');
            
            document.body.appendChild(particle);
            particles.push(particle);
            
            setTimeout(() => {
                particle.remove();
            }, 800);
        }
        
        // Adicionar keyframes se não existirem
        if (!document.querySelector('#particle-animation')) {
            const style = document.createElement('style');
            style.id = 'particle-animation';
            style.textContent = `
                @keyframes particle-explosion {
                    to {
                        transform: translate(var(--x), var(--y));
                        opacity: 0;
                        scale: 0;
                    }
                }
            `;
            document.head.appendChild(style);
        }
    }

    function shakeElement(element) {
        element.style.animation = 'shake 0.5s ease-in-out';
        setTimeout(() => {
            element.style.animation = '';
        }, 500);
        
        // Adicionar keyframes de shake se não existirem
        if (!document.querySelector('#shake-animation')) {
            const style = document.createElement('style');
            style.id = 'shake-animation';
            style.textContent = `
                @keyframes shake {
                    0%, 100% { transform: translateX(0); }
                    10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
                    20%, 40%, 60%, 80% { transform: translateX(5px); }
                }
            `;
            document.head.appendChild(style);
        }
    }

    function pulseElement(element, color = '#667eea') {
        const originalBoxShadow = element.style.boxShadow;
        element.style.boxShadow = `0 0 20px ${color}, 0 0 40px ${color}`;
        element.style.transform = 'scale(1.05)';
        
        setTimeout(() => {
            element.style.boxShadow = originalBoxShadow;
            element.style.transform = '';
        }, 300);
    }

    // Função para atualizar a interface com os dados do servidor
    function atualizarUI(dados) {
        // Atualiza a palavra secreta com animação
        const letrasAtuais = Array.from(palavraSecretaContainer.children);
        dados.letras_corretas.forEach((letra, index) => {
            if (letrasAtuais[index]) {
                const letraElement = letrasAtuais[index];
                if (letraElement.textContent !== letra && letra !== '_') {
                    // Nova letra descoberta - animação especial
                    letraElement.textContent = letra;
                    letraElement.style.animation = 'letterReveal 0.5s ease';
                    createParticles(letraElement, '#667eea');
                    playSound(800, 0.2);
                }
            }
        });
        
        // Se não há elementos suficientes, recriar toda a estrutura
        if (letrasAtuais.length !== dados.letras_corretas.length) {
            palavraSecretaContainer.innerHTML = dados.letras_corretas.map(letra => 
                `<span class="letra-box">${letra}</span>`
            ).join('');
        }
        
        // Atualiza as letras erradas com animação
        const letrasErradasAntigas = letrasErradasContainer.textContent;
        const novasLetrasErradas = dados.letras_erradas.join(', ');
        
        if (letrasErradasAntigas !== novasLetrasErradas && dados.letras_erradas.length > 0) {
            letrasErradasContainer.textContent = novasLetrasErradas;
            
            // Se uma nova letra errada foi adicionada
            if (dados.letras_erradas.length > letrasErradasAntigas.split(',').filter(l => l.trim()).length) {
                shakeElement(letrasErradasContainer.closest('.info-card'));
                playSound(200, 0.3, 'sawtooth');
            }
        } else {
            letrasErradasContainer.textContent = novasLetrasErradas;
        }

        // Atualiza o número de tentativas com animação
        const tentativasAntigas = parseInt(tentativasContainer.textContent) || 0;
        const novasTentativas = dados.tentativas;
        
        if (tentativasAntigas !== novasTentativas) {
            tentativasContainer.textContent = novasTentativas;
            
            if (novasTentativas < tentativasAntigas) {
                // Perdeu uma vida
                pulseElement(tentativasContainer.closest('.info-card'), '#e91e63');
                shakeElement(forcaContainer);
            }
        }
        
        // Atualiza a imagem da forca com transição suave
        const novaImagem = `/static/img/forca_${dados.tentativas}.png`;
        if (forcaImg.src !== window.location.origin + novaImagem) {
            forcaImg.style.opacity = '0.5';
            forcaImg.style.transform = 'scale(0.9)';
            
            setTimeout(() => {
                forcaImg.src = novaImagem;
                forcaImg.style.opacity = '1';
                forcaImg.style.transform = 'scale(1)';
            }, 150);
        }

        // Exibe mensagens com animação
        if (dados.mensagem) {
            mensagemContainer.textContent = dados.mensagem;
            mensagemContainer.style.animation = 'messageSlide 0.5s ease';
            
            // Efeito especial para vitória/derrota
            if (dados.jogo_acabou) {
                if (dados.mensagem.includes('Parabéns') || dados.mensagem.includes('ganhou')) {
                    createParticles(mensagemContainer, '#2ecc71');
                    playSound(523, 0.2); // C5
                    setTimeout(() => playSound(659, 0.2), 100); // E5
                    setTimeout(() => playSound(784, 0.3), 200); // G5
                } else {
                    shakeElement(mensagemContainer);
                    playSound(150, 0.5, 'sawtooth');
                }
            }
        }
        
        // Se o jogo acabou, desabilita os botões e mostra o de reiniciar
        if (dados.jogo_acabou) {
            btnAdivinhar.disabled = true;
            inputLetra.disabled = true;
            btnReiniciar.style.display = 'inline-flex';
            
            // Animação do botão reiniciar
            setTimeout(() => {
                btnReiniciar.style.animation = 'bounceIn 0.8s ease';
            }, 500);
        } else {
            btnAdivinhar.disabled = false;
            inputLetra.disabled = false;
            btnReiniciar.style.display = 'none';
        }
    }

    // Função para enviar a letra ao servidor
    async function adivinharLetra() {
        const letra = inputLetra.value.toUpperCase().trim();
        
        if (letra === '') {
            mensagemContainer.textContent = 'Por favor, digite uma letra.';
            shakeElement(inputLetra);
            playSound(300, 0.2, 'square');
            return;
        }
        
        if (!/^[A-ZÁÀÂÃÉÊÍÓÔÕÚÇ]$/.test(letra)) {
            mensagemContainer.textContent = 'Por favor, digite apenas uma letra válida.';
            shakeElement(inputLetra);
            playSound(300, 0.2, 'square');
            return;
        }

        // Animação de loading no botão
        const originalText = btnAdivinhar.innerHTML;
        btnAdivinhar.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Verificando...';
        btnAdivinhar.disabled = true;
        inputLetra.disabled = true;

        try {
            const response = await fetch('/adivinhar', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ letra: letra })
            });
            
            const dados = await response.json();
            atualizarUI(dados);
            
            inputLetra.value = ''; // Limpa o campo de entrada
            
            // Efeito visual no input
            pulseElement(inputLetra, '#667eea');
            
            if (!dados.jogo_acabou) {
                inputLetra.focus(); // Coloca o foco de volta no campo
            }
            
        } catch (error) {
            console.error('Erro ao adivinhar:', error);
            mensagemContainer.textContent = 'Erro ao se conectar com o servidor.';
            shakeElement(mensagemContainer);
            playSound(200, 0.5, 'sawtooth');
        } finally {
            // Restaura o botão
            setTimeout(() => {
                btnAdivinhar.innerHTML = originalText;
                if (!btnAdivinhar.disabled) {
                    btnAdivinhar.disabled = false;
                    inputLetra.disabled = false;
                }
            }, 300);
        }
    }

    // Função para reiniciar o jogo
    async function reiniciarJogo() {
        // Animação de loading
        const originalText = btnReiniciar.innerHTML;
        btnReiniciar.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Reiniciando...';
        btnReiniciar.disabled = true;
        
        // Efeito visual de reset
        createParticles(btnReiniciar, '#2ecc71');
        playSound(440, 0.3);

        try {
            const response = await fetch('/reiniciar', {
                method: 'POST'
            });
            const dados = await response.json();
            
            // Limpa mensagens
            mensagemContainer.textContent = '';
            
            // Atualiza UI
            atualizarUI(dados);
            
            // Foca no input
            setTimeout(() => {
                inputLetra.focus();
            }, 500);
            
        } catch (error) {
            console.error('Erro ao reiniciar:', error);
            mensagemContainer.textContent = 'Erro ao reiniciar o jogo.';
            shakeElement(mensagemContainer);
        } finally {
            setTimeout(() => {
                btnReiniciar.innerHTML = originalText;
                btnReiniciar.disabled = false;
            }, 500);
        }
    }

    // Adiciona os eventos aos botões e ao campo de input
    btnAdivinhar.addEventListener('click', adivinharLetra);
    
    inputLetra.addEventListener('keyup', (event) => {
        if (event.key === 'Enter') {
            adivinharLetra();
        }
    });
    
    // Efeito visual no input quando digita
    inputLetra.addEventListener('input', (event) => {
        const letra = event.target.value.toUpperCase();
        if (letra && /^[A-ZÁÀÂÃÉÊÍÓÔÕÚÇ]$/.test(letra)) {
            pulseElement(inputLetra, '#667eea');
            playSound(600, 0.1);
        }
        event.target.value = letra;
    });
    
    btnReiniciar.addEventListener('click', reiniciarJogo);
    
    // Efeitos hover nos botões
    btnAdivinhar.addEventListener('mouseenter', () => {
        if (!btnAdivinhar.disabled) {
            playSound(500, 0.05);
        }
    });
    
    btnReiniciar.addEventListener('mouseenter', () => {
        if (!btnReiniciar.disabled) {
            playSound(600, 0.05);
        }
    });
    
    // Inicialização com efeito
    setTimeout(() => {
        inputLetra.focus();
        pulseElement(inputLetra, '#667eea');
    }, 1000);
});