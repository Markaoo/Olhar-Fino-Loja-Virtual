import type { Metadata } from "next";
import { store, whatsappLink } from "@/lib/store";
import styles from "../texto.module.css";

export const metadata: Metadata = {
  title: "Privacidade",
  description: "Quais dados o site da Óticas Olhar Fino usa, para quê e com quem compartilha.",
};

/*
 * Descreve o que o código faz hoje. Ao ligar o banco de pedidos, atualizar
 * esta página (onde os pedidos ficam guardados e por quanto tempo).
 * Rascunho para revisão do dono antes da loja ir ao ar.
 */
export default function PrivacyPage() {
  return (
    <div className={`container section ${styles.page}`}>
      <span className="eyebrow">Transparência</span>
      <h1>Privacidade e seus dados</h1>
      <p className={styles.lead}>
        A {store.name} usa seus dados para atender seus pedidos e enviar os avisos que você solicitar, de acordo com a Lei Geral de Proteção de Dados (LGPD).
      </p>

      <section className={styles.prose}>
        <h2>O que fica no seu navegador</h2>
        <p>
          O carrinho, as escolhas de lente e a receita que você digitar ficam guardados no seu próprio navegador, para você não perder nada ao trocar
          de página. A receita digitada <strong>não é enviada para os nossos servidores nem para o Mercado Pago</strong>: ela só sai do seu aparelho
          quando você envia a mensagem do pedido para a loja pelo WhatsApp.
        </p>

        <h2>O que enviamos para fazer o pedido</h2>
        <p>A foto de receita anexada voluntariamente no checkout fica vinculada ao pedido em área privada. A equipe de atendimento e gestão da sua loja pode consultá-la para conferir o grau e preparar as lentes.</p>
        <ul>
          <li>Nome, e-mail e celular: para identificar o pedido e avisar quando estiver pronto.</li>
          <li>Endereço: para enviar o pedido. Ele vai para a transportadora só na etiqueta de envio.</li>
          <li>Itens e valores: o preço é sempre recalculado pelo site, nunca aceito como veio do navegador.</li>
        </ul>

        <h2>Aviso de reposição</h2>
        <p>Ao pedir um aviso, você informa seu WhatsApp e a armação escolhida. A equipe usa o número para avisar sobre a reposição e o remove da fila ao concluir o contato. Você também pode pedir a remoção diretamente à loja.</p>

        <h2>Compra não concluída</h2>
        <p>
          Quando você preenche nome e celular no checkout, guardamos esses dados junto com os itens do carrinho, mesmo antes de pagar. Se a compra não
          for concluída, a nossa equipe pode te chamar no WhatsApp para ajudar com esse pedido. Se não quiser receber o contato, é só responder na
          conversa ou pelo nosso WhatsApp, e não te chamamos mais. Sem compra, esses dados são apagados sozinhos em até 30 dias.
        </p>

        <h2>Medição do site</h2>
        <p>
          Contamos, de forma anônima, por quais páginas as visitas passam (por exemplo: viu um produto, abriu o carrinho, começou o checkout) e de
          qual anúncio ou site vieram. Para isso usamos um código aleatório que vale só enquanto a aba está aberta, sem cookies, sem nome, contato ou
          endereço de IP. Esses números ficam com a loja por até 180 dias e servem para melhorar o site.
        </p>
        <p>
          Para saber se os nossos anúncios no Facebook e no Instagram funcionam, o servidor do site avisa a Meta quando uma visita vê uma página,
          um produto, coloca no carrinho, começa o checkout ou compra (API de Conversões da Meta). Junto vão o endereço de IP, o tipo de navegador,
          a página e, se você veio de um anúncio, o código do clique. Se você preencher o checkout, a Meta pode receber também seu celular, e-mail e
          primeiro nome de forma embaralhada (código hash), nunca o texto original. Fazemos isso com base no nosso interesse legítimo em medir a
          publicidade (LGPD, art. 7º, IX).
        </p>
        <p>
          Usamos também o pixel da Meta no seu navegador, que grava cookies próprios (como o _fbp) para ligar a visita ao anúncio. Se não
          quiser essa medição, bloqueie cookies de terceiros ou use a navegação anônima do seu navegador, ou peça pelo WhatsApp da loja para
          não ter seus dados usados em anúncios.
        </p>

        <h2>Pagamento</h2>
        <p>
          Os pagamentos são processados pelo Mercado Pago. Para o Pix, enviamos seu e-mail e primeiro nome, como o Mercado Pago exige. No cartão,
          você digita os dados no ambiente do Mercado Pago: o site não vê nem guarda o número do cartão.
        </p>

        <h2>Consulta de CEP</h2>
        <p>
          Ao digitar o CEP na entrega, o site consulta o serviço público ViaCEP para preencher o endereço e o Melhor Envio para estimar o prazo do
          transporte. Nessas consultas vão só o CEP e o valor dos itens, sem nome nem contato.
        </p>

        <h2>Seus direitos</h2>
        <p>
          Você pode pedir para ver, corrigir ou apagar seus dados a qualquer momento. Para apagar o que está no navegador, basta limpar os dados do
          site nas configurações do navegador.
        </p>
      </section>

      <div className={styles.help}>
        <p>
          <strong>Dúvidas sobre seus dados?</strong> Fale com a gente.
        </p>
        <a className="btn btn-outline" href={whatsappLink("Olá! Tenho uma dúvida sobre meus dados no site.")} target="_blank" rel="noopener noreferrer">
          Falar no WhatsApp
        </a>
      </div>
    </div>
  );
}
