# Sislop

Site público e portal interno da banda, em português, com Cloudflare Workers + D1. Login por usuário e senha, sem e-mail. Endereço gratuito `sislop.<subdomínio-da-conta>.workers.dev`. Use **somente a conta Cloudflare criada com sisloprock@gmail.com**; o fato de o GitHub estar em EcoutStudio não conecta a Cloudflare da Ecout.

## Equipe e permissões

| Usuário | Integrante | Permissão |
|---|---|---|
| `henrique` | Henrique Melo | Administrador, todos os módulos e gestão de acessos |
| `antonio` | Antônio Anísio | Todos os módulos, incluindo financeiro |
| `breno` | Breno Phernan | Todos os módulos, incluindo financeiro |
| `cassio` | Cassio Ledo | Todos os módulos, incluindo financeiro |

Nenhuma conta possui senha padrão. Henrique cria a própria senha no primeiro acesso. Depois, em **Acessos da equipe**, gera uma senha temporária para cada integrante, compartilha diretamente com ele e pode redefinir senhas ou desativar acessos. A troca da senha temporária é obrigatória antes de acessar dados. Senhas têm de 12 a 128 caracteres. Não há recuperação por e-mail.

Senhas são armazenadas com PBKDF2-SHA256 (100 mil iterações, salt aleatório individual); sessões de 12h usam tokens aleatórios armazenados como hash e cookies HttpOnly, Secure e SameSite Strict. A API verifica permissões e origem das operações; login/configuração inicial possuem limites de tentativas. Alterar/redefinir senha ou desativar conta invalida sessões, incluindo verificações de versão contra corridas de login. Logs de auditoria não incluem senhas ou tokens.

## Desenvolvimento

Node.js 24 e npm. Use o checkout existente; cada tarefa cloud já é isolada, sem necessidade de worktree.

```sh
npm ci
npm run db:local
npm run dev
```

O D1 local fica em `.wrangler/`, separado da produção. Para exercitar o login real, cadastre uma chave local em `.dev.vars` (arquivo ignorado): `SETUP_TOKEN="<chave-aleatória-local-de-pelo-menos-32-caracteres>"`. Abra `/portal` e configure Henrique. Nunca comite esse arquivo. Para trabalhar apenas nos módulos, o modo opcional `npx wrangler dev --ip 127.0.0.1 --var DEV_AUTH:true` permite acesso local sem senha. Esse modo é aceito somente em loopback e não deve ser configurado em produção.

```sh
npm test
npm run build
npx playwright install --with-deps chromium
npm run test:e2e
```

Com Chromium instalado no sistema: `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:e2e`. Testes de autenticação criam/recriam exclusivamente `.wrangler/auth-test`; os demais testes usam D1 local e removem os registros criados. Não execute testes contra produção. Orientações do ambiente cloud: `docs/cloud-setup.sh` e `docs/cloud-start.md`.

## Publicação automática: Cloudflare Workers Builds

O usuário conectou o Worker `sislop` ao GitHub, branch `codex/sislop-platform`, com builds desativados. O workflow GitHub Actions executa **somente validação**, evitando duas publicações concorrentes.

1. Confirme que a conta Cloudflare é a **Sislop**. O banco D1 criado nessa conta é `sislop`, ID `1a29e347-141e-4d17-83cd-be2d52fd2696`.
2. Em Worker `sislop` → Settings → Builds → Build variables and secrets, adicione a variável de texto `CLOUDFLARE_DATABASE_ID` com esse UUID. Não é uma senha.
3. Configure os comandos de build:

**Build command**
```sh
npm run deploy:config
```

**Deploy command**
```sh
npx wrangler d1 migrations apply sislop --remote --config wrangler.deploy.json && npx wrangler deploy --config wrangler.deploy.json
```

Deixe preview builds desativados para não compartilhar o banco de produção com previews. Se a integração solicitar um token de deploy, use um token exclusivo da conta Sislop com Workers Scripts Edit e D1 Edit. Nunca use tokens/IDs da Cloudflare da Ecout. Workers Builds gerencia suas próprias credenciais de deploy; não copie tokens para o código.

4. Em Worker `sislop` → Settings → Variables and Secrets (as variáveis de **execução do Worker**, não de build), crie um **Secret** chamado `SETUP_TOKEN`. Gere e guarde privadamente uma chave aleatória de pelo menos 32 caracteres, preferencialmente com um gerenciador de senhas. Ela serve apenas para criar a primeira conta de administrador; não é a senha de Henrique e não deve ser enviada no chat. Cadastre-a antes ou imediatamente depois do primeiro deploy, antes de acessar a configuração inicial. Se ela estiver ausente, a configuração inicial permanece bloqueada.
5. Ative os builds e dispare um build da branch conectada. O deploy aplica as migrações aditivas `0001`, `0002` e `0003`; não exclui registros existentes. `npm run deploy:config` só gera a configuração com o ID D1, sem exigir e-mails ou Cloudflare Access. Não é necessário configurar `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD` ou `TEAM_EMAILS`.
6. Abra o endereço `workers.dev` do Worker, entre em `/portal`, informe a chave de configuração e escolha sua senha de Henrique. Depois de concluir, remova o secret `SETUP_TOKEN` das configurações do Worker. Mesmo que fique presente, a API não permite configurar Henrique outra vez.
7. Como Henrique, gere os acessos de Antônio, Breno e Cassio. Cada um entra com seu usuário e a senha temporária, troca a senha e faz login novamente. Todos têm acesso financeiro; somente Henrique vê e usa a administração de contas.
8. Valide em produção: site e `/api/public` públicos; `/api/internal/finance` sem sessão retorna 401; integrante não consegue administrar contas (403); registros privados não aparecem no site. Só então considere a publicação concluída.

Não é necessário configurar Cloudflare Access para o portal. Caso tenha criado uma proteção Access anteriormente, remova apenas as regras do aplicativo **Sislop** que interceptam `/portal*` e `/api/*`, para permitir o login próprio da aplicação; não altere outros aplicativos ou a conta Ecout.

## Funcionalidades e operação

- Público: agenda, publicações com texto e links de mídia kit; contato `sisloprock@gmail.com`.
- Portal: criar, editar e excluir shows, tarefas com responsáveis, contatos, receitas/despesas em BRL, publicações e mídia kit. Calendário em lista cronológica reúne shows e prazos.
- Publicação explícita por registro; observações internas, contatos, tarefas e finanças não são retornados pela API pública.
- Mídia kit usa links HTTPS para arquivos existentes. Upload, integração de redes sociais, pagamentos e sincronização Google Calendar não estão implementados.
- Auditoria registra alterações em `audit_log`; não é sistema contábil fiscal.

D1 é o banco compartilhado. Não o recrie em atualizações. Antes de alterar esquemas, faça backup fora do Git com `wrangler d1 export` usando a configuração de produção. Exportações contêm dados privados. As migrações já aplicadas são controladas pelo Wrangler. Se Henrique esquecer a senha e não tiver nenhuma sessão válida, será necessária recuperação administrativa pelo proprietário da conta Cloudflare, fora do portal; reinstalar o site ou recolocar SETUP_TOKEN não redefine uma conta existente.

A arquitetura usa recursos com plano gratuito e não exige domínio, R2 ou serviço de e-mail. Verifique as quotas e eventuais opções pagas na conta da Sislop. Nenhuma alteração na Cloudflare da Ecout é necessária.

## Disparar o primeiro build após conectar o GitHub

Reconectar o GitHub e salvar variáveis não publica automaticamente o código que já estava na branch. Um novo push para `codex/sislop-platform` pode disparar o primeiro build depois de habilitar os builds. Na aba Deployments, uma versão descrita como `Add secret: SETUP_TOKEN` representa apenas a atualização do segredo no Worker anterior; não confirma publicação do projeto. Confira o resultado do build do GitHub e, em caso de falha, consulte os logs antes de tentar novamente.

## Central de trabalho e planejamento inicial

A migração `0004_diamantado_planning.sql` adiciona uma única vez 19 tarefas, 7 rascunhos de conteúdo, 2 sessões de gravação, 1 show e 2 blocos de mídia kit. Ela não altera contas, senhas ou registros existentes. IDs fixos e `INSERT OR IGNORE` impedem duplicações; as edições da banda não são sobrescritas por próximos deploys.

Informações confirmadas pela banda: gravações em 15 e 22/11/2026; apresentação no **Puple Reis, Curitiba, 12/12/2026, 20h–21h**; repertório a receber de Henrique; lançamento de **DIAMANTADO** ainda sem data. Horários seguem Brasília. Responsáveis, prazos de tarefas e ideias editoriais são sugestões identificadas para revisão. Não foram inventados contatos, valores financeiros ou músicas. Nenhum item inicial é publicado automaticamente no site ou em redes sociais.

A visão geral reúne próximas ações, compromissos e distribuição de tarefas. Tarefas possuem prioridade, projeto, frente de trabalho e checklist; podem ser vistas em lista ou quadro de etapas. Busca e filtros ajudam a localizar registros. A agenda agrupa shows, sessões, prazos de tarefas e planejamento editorial. Todos os integrantes podem criar, editar e excluir os registros; somente Henrique acessa a aba discreta **Controle de pessoas**, com permissão também verificada no servidor.

A edição pela interface usa a versão do registro para detectar atualizações concorrentes. Se outra pessoa editar primeiro, o portal pede para carregar a versão atual em vez de sobrescrevê-la. Use **Atualizar** para buscar alterações da equipe.

O mídia kit público está em `/midia-kit`, com seções editáveis no portal (biografia, release, integrantes, fotos, vídeos, ficha técnica, links e contato), links de arquivos e opção de impressão/PDF. Só blocos marcados como públicos aparecem nessa página. O arquivo do mídia kit original ainda precisa ser fornecido pela banda para adaptação; não há upload de arquivos ou integração direta com ABRAMUS/redes sociais.

## Adaptação do mídia kit fornecido pela banda

A migração `0005_media_kit_content.sql` adapta o PDF de janeiro de 2022 para blocos editáveis: história, sonoridade, formação atual de quatro integrantes, trabalhos anteriores, DIAMANTADO e base técnica. A mão da antiga capa não foi importada, e o PDF antigo não é disponibilizado publicamente. A biografia inicial só é atualizada se ainda estiver intocada desde o planejamento; alterações feitas pela banda são preservadas. Os novos blocos começam em revisão e privados. Telefone, métricas e referências de redes sociais antigas ficam apenas nas observações internas até serem conferidos.

No portal, use **Prévia do mídia kit** para ver `/midia-kit?preview=1` com os rascunhos. Ela consulta a API autenticada; não concede acesso público aos conteúdos privados. Edite cada bloco em **Mídia kit**, revise a seção e marque como público apenas quando aprovado.

O mapa de palco foi redesenhado como esquema sem escala baseado na referência: guitarra/voz ao centro, baixo/voz à direita, teclado/voz à esquerda e bateria ao fundo. A numeração de retornos foi organizada em 1/2/3/4 porque a imagem repete o número 4. Três microfones referem-se às vozes; microfonação da bateria, saídas/DIs do teclado, input list e backline seguem para alinhamento. A sugestão de 8 × 6 m não é tratada como exigência contratual.

Cada bloco de mídia kit pode receber uma imagem complementar JPG, PNG ou WebP de até 1 MiB pelo portal. As imagens são armazenadas no D1 com verificação de formato e tamanho, sem serviço ou conta adicional. Uma imagem privada exige sessão válida; ao retirar a publicação do bloco, seu endereço também deixa de ser público. As imagens não viram capa automaticamente. Essa opção permite enviar a foto secundária compartilhada na conversa sem alterar código. A fotografia secundária da formação, enviada antes do ZIP da capa, ainda precisa ser adicionada por esse campo. Não foram copiadas fotos de terceiros ou escolhida uma foto principal.

## Presença, autoria e colaboradores

A migração `0006_collaboration.sql` adiciona presença e histórico detalhado, preserva as quatro contas da banda com acesso completo e publica o show confirmado no Puple Reis na agenda pública. A publicação muda somente a visibilidade desse show; gravações e rascunhos continuam privados.

- **Equipe online:** atualiza a cada 30 segundos enquanto a aba está visível. Considera atividade nos últimos 90 segundos e sessões ainda válidas; não representa uma conexão contínua nem monitoramento de teclado. Várias sessões da mesma pessoa contam uma vez.
- **Autoria:** novos registros exibem quem criou e atualizou; tarefas mostram quem concluiu. Etapas do checklist recebem autor e horário no servidor. O cliente não pode escolher esses autores. Histórico detalhado e comentários ficam em **Atividade**; na visão geral há um resumo da equipe.
- **Registros anteriores:** nomes só são recuperados quando havia registro de auditoria; os demais aparecem como planejamento inicial. O histórico não inventa quem marcou etapas antigas.
- **Concorrência:** alterações com versão antiga são recusadas e não geram eventos falsos no histórico.

Henrique pode criar colaboradores em **Controle de pessoas**, gerando usuário e senha temporária de uso inicial. Não há envio automático por e-mail: compartilhe o acesso diretamente. Os quatro integrantes mantêm todos os módulos, e somente Henrique administra contas.

| Perfil de colaborador | Pode editar | Pode consultar adicionalmente | Financeiro |
|---|---|---|---|
| Equipe completa | Todos os módulos | — | Completo |
| Conteúdo e edição | Tarefas, conteúdo, mídia kit | Shows | Sem acesso |
| Produção | Tarefas, shows, contatos | Conteúdo e mídia kit | Sem acesso |
| Financeiro | Tarefas e financeiro | Shows, contatos, conteúdo e mídia kit | Completo |
| Somente leitura | Nenhum módulo | Tarefas, shows, conteúdo e mídia kit | Sem acesso |

A permissão **Pode publicar no site** é separada e começa desmarcada para colaboradores. Sem ela, não se pode publicar, alterar ou excluir materiais já públicos, inclusive suas imagens. Comentários internos continuam disponíveis nos módulos em que a pessoa pode editar. Alterar perfil ou desativar uma conta encerra suas sessões. Essas restrições são verificadas pelo servidor, inclusive no histórico, na API e nos uploads, além da interface. Os perfis são por módulo; ainda não há restrição por projeto ou tarefa específica.

## Identidade de DIAMANTADO e página pública

O site e o portal usam a paleta azul profundo/ciano/preto indicada pela banda. A página pública foi simplificada: DIAMANTADO primeiro, agenda pública em seguida e contato/mídia kit no encerramento. Novidades aparecem somente quando há publicações aprovadas. O selo **EM BREVE** usa brilho e pulso lentos, desativados com a preferência de movimento reduzido; não há data ou contagem regressiva inventada.

A arte original será apresentada integralmente, com `object-fit: contain`, iluminação de fundo e transição suave nas bordas. O nome e a assinatura não são substituídos ou recriados. O destaque usa a imagem pública do bloco **Capa de DIAMANTADO**, categoria **Capa do álbum**, e também a apresenta no resumo do portal. Uma imagem privada nunca é usada como capa pública. Se o carregamento da imagem falhar, há uma composição tipográfica de apoio, sem recriar a ilustração. A original foi recebida no ZIP `0T4A7477.zip` e incorporada diretamente em `public/assets/`, com versões WebP de 480, 960 e 1600 pixels de largura. As versões mantêm enquadramento, proporção e assinatura, com metadados fotográficos removidos e compressão para carregamento rápido. O site usa `srcset` para escolher a resolução adequada. A imagem-base é um recurso público da identidade visual; se uma substituição enviada pelo portal deixar de ser pública, o destaque retorna à arte-base oficial. Imagens privadas de outros materiais continuam protegidas.

## Prévia de links no WhatsApp e redes sociais

A página inicial e o mídia kit incluem Open Graph e Twitter Cards no HTML entregue pelo servidor, com título, descrição, URL canônica no domínio `https://sislop.com.br` e imagem JPEG pública de 1200 × 630. Não é necessário executar JavaScript ou entrar no portal para obter esses dados. A imagem de compartilhamento usa a arte original inteira de DIAMANTADO junto ao nome da banda, EM BREVE e ao domínio. Ela não é uma captura do portal ou de dados privados.

Arquivo versionado: `public/assets/sislop-diamantado-share-v1.jpg`. Para atualizar o visual futuramente, gere uma nova versão e altere as URLs das tags, evitando reaproveitar uma imagem antiga do cache. O WhatsApp pode manter prévias antigas e não atualiza mensagens já enviadas. Após o deploy, envie o link novamente; uma URL com parâmetro novo pode ajudar a testar uma nova consulta.

Para regenerar o cartão a partir de sua composição editável: `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium node scripts/render-share-card.js` nesta máquina. Sem navegador do sistema, instale o Chromium do Playwright e omita essa variável. O HTML da composição fica em `scripts/share-card.html`; a arte não é redesenhada nem recortada.

O Worker redireciona `www.sislop.com.br` e HTTP para `https://sislop.com.br`, preservando caminho e parâmetros. Ambos os nomes precisam continuar conectados como domínios personalizados na Cloudflare, com certificados válidos: o redirecionamento só executa depois que a requisição chega ao Worker. Isso unifica os endereços de compartilhamento; o reconhecimento de texto sem protocolo como link e o cache da prévia continuam sob controle do WhatsApp.

## SISTOM, o afinador

Aplicativo de celular em `https://afinador.sislop.com.br`, para adicionar à tela de início do iPhone. Os arquivos ficam em `public/afinador/` e são servidos pelo mesmo Worker; nesse subdomínio não existem portal nem API. Para desenvolver, abra `/afinador/` no servidor local.

- O microfone é analisado no próprio aparelho (`pitch.js`); nenhum som é gravado ou enviado. O navegador só libera o microfone em HTTPS ou em localhost.
- Instrumentos e afinações ficam em `tunings.js`, em cifra, da corda mais grave para a mais aguda.
- Depois de alterar qualquer arquivo do app, rode `node scripts/afinador-versao.js`. Isso atualiza a versão do cache offline; `npm test` falha se for esquecido.
- O ícone é gerado de `scripts/afinador-icon.svg`.
- O domínio personalizado `afinador.sislop.com.br` precisa continuar conectado ao Worker `sislop` na Cloudflare.
