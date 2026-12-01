# Spring Petclinic A3 — alterações reais

Os arquivos originais enviados pelo usuário foram extraídos dos dois arquivos RAR. O frontend continua sendo o Angular clássico (`spring-petclinic-angular`), com mesma barra de navegação, recursos visuais e organização de rotas.

## Mudanças implementadas no frontend

1. Owners: busca local por nome, cidade, telefone, endereço e nome do animal a partir da lista completa retornada pela API, eliminando a falha em que uma busca sem resultados deixava `owners = null`.
2. Owners: paginação de 10, 25 ou 50 registros, contagem de resultados, indicação de estado vazio e carregamento.
3. Owners: corrigida marcação inválida que aninhava linhas `<tr>` dentro de uma célula da tabela.
4. Veterinarians: filtro por nome e especialidade, mensagens de carregamento e contagem.
5. Exclusões de veterinário e animal: confirmação antes de executar requisição destrutiva.
6. Formulários de proprietários: nomes acentuados, validação de telefone com 10 ou 11 dígitos, impedimento de envio repetido enquanto uma operação está em andamento.
7. API de pesquisa: parâmetros de busca tratados com `encodeURIComponent`.

## Sem redesign

Navbar, marca, imagens, classes de Bootstrap, rotas e principais componentes permanecem originais. Não foi utilizado o `petclinic-v2-web`.

## Validação e limitações

- Os arquivos foram inspecionados e atualizados; os inicializadores foram escritos para Windows.
- A instalação `npm ci --offline` falhou por pacote fora do cache; a tentativa online não terminou no limite de execução. Assim, compilação Angular não validada.
- Os testes Java/Maven e a operação integrada não foram executados nesta entrega; não se pode afirmar que está tudo sem bugs.
- Este pacote contém os DOIS projetos completos em código-fonte, mas não contém `node_modules` ou dependências Java baixadas; serão instaladas na máquina do usuário.
