import random
from flask import Flask, render_template, request, jsonify, session

app = Flask(__name__)
# A chave secreta é necessária para usar sessões no Flask.
# Use uma string aleatória e complexa em um projeto real.
app.secret_key = 'sua_chave_secreta_aqui'

# Lista de palavras para o jogo
palavras = [
    'programacao', 'python', 'desenvolvimento', 'web', 'flask',
    'tecnologia', 'computador', 'algoritmo'
]

def iniciar_jogo():
    """Inicializa um novo jogo da forca."""
    palavra_escolhida = random.choice(palavras).upper()
    # Adiciona a palavra e o número de tentativas à sessão
    session['palavra'] = palavra_escolhida
    session['letras_corretas'] = ['_' for _ in palavra_escolhida]
    session['letras_erradas'] = []
    session['tentativas'] = 6

@app.route('/')
def home():
    """Rota principal que exibe a página do jogo."""
    if 'palavra' not in session:
        iniciar_jogo()
    return render_template('index.html',
                           letras_corretas=session['letras_corretas'],
                           letras_erradas=session['letras_erradas'],
                           tentativas=session['tentativas'])

@app.route('/adivinhar', methods=['POST'])
def adivinhar():
    """Rota para processar a tentativa do jogador."""
    data = request.get_json()
    letra = data['letra'].upper()
    
    palavra = session['palavra']
    letras_corretas = session['letras_corretas']
    letras_erradas = session['letras_erradas']
    tentativas = session['tentativas']

    mensagem = ""
    jogo_acabou = False
    vitoria = False

    # Verifica se a letra já foi adivinhada
    if letra in letras_corretas or letra in letras_erradas:
        mensagem = "Você já tentou essa letra. Tente outra!"
    
    # Se a letra está na palavra
    elif letra in palavra:
        for i, char in enumerate(palavra):
            if char == letra:
                letras_corretas[i] = letra
        
        if '_' not in letras_corretas:
            vitoria = True
            jogo_acabou = True
            mensagem = "Parabéns! Você venceu!"
    
    # Se a letra não está na palavra
    else:
        letras_erradas.append(letra)
        tentativas -= 1
        
        if tentativas <= 0:
            jogo_acabou = True
            mensagem = f"Fim de jogo! A palavra era: {palavra}"

    # Atualiza as informações da sessão
    session['letras_corretas'] = letras_corretas
    session['letras_erradas'] = letras_erradas
    session['tentativas'] = tentativas

    # Retorna o estado atual do jogo para o frontend
    return jsonify({
        'letras_corretas': letras_corretas,
        'letras_erradas': letras_erradas,
        'tentativas': tentativas,
        'mensagem': mensagem,
        'jogo_acabou': jogo_acabou,
        'vitoria': vitoria
    })

@app.route('/reiniciar', methods=['POST'])
def reiniciar():
    """Rota para reiniciar o jogo."""
    iniciar_jogo()
    return jsonify({
        'letras_corretas': session['letras_corretas'],
        'letras_erradas': session['letras_erradas'],
        'tentativas': session['tentativas'],
        'mensagem': "Novo jogo iniciado!"
    })

if __name__ == '__main__':
    app.run(debug=True)