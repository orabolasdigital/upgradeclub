import { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';

export function useWhatsApp() {
  const [config, setConfig] = useState({
    centralNumber: '5511963517102',
    msgVoucher: 'Oi Rick,\nSou *cliente novo* e vou conhecer o clube essa semana\nEmiti meu *voucher de {valor} de consuma*, podem confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Emissão: {geracao}\n- Validade: {validade}\n- CPF: {cpf}\n- Voucher: {codigo}',
    msgIngresso: 'Oi Rick,\nFiz uma compra de ingresso antecipado pelo site, pode confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Evento: {evento}\n- Data: {data}\n- Voucher: {codigo}\n\n*Orientações para o cliente:*\n- Apresente esta mensagem na entrada para validação na portaria.\n- O ingresso é pessoal, intransferível e é válido exclusivamente na data do evento.',
    msgLocacao: 'Oi Rick,\nFiz uma solicitação de reserva do clube, podem confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Tipo: {tipo}\n- Valor: {valor}\n- Agendamento: {data}\n- Horário: {horario}\n- Voucher: *{codigo}*',
    msgLoja: 'Oi Rick,\nFiz uma compra na loja pelo site, pode confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Itens: {itens}\n- Envio: {envio}\n- Prazo: {prazo}',
    msgAcessorios: 'Oi Rick,\nFiz uma solicitação de reserva de acessórios, podem confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Itens: {itens}',
    msgGeral: 'Oi Rick,\nVim pelo site!\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Assunto: {assunto}\n- Tipo: {classificacao}',
    msgResgateVip: 'Oi Rick,\nResgatei o voucher VIP para sábado, pode me confirmar?\n\nNome: {nome}\nWhatsApp: {whatsapp}\nE-mail: {email}\nVoucher: {codigo}\n\nEvento: {evento}\nData: {data}',
    msgMassagem: 'Oi Rick,\nFiz uma solicitação de agendamento de massagem pelo site, podem confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Tipo: {tipo}\n- Valor: {valor}\n- Agendamento: {data}\n- Horário: {horario}',
    msgBarbearia: 'Oi Rick,\nFiz uma solicitação de agendamento de barbearia pelo site, podem confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Tipo: {tipo}\n- Valor: {valor}\n- Agendamento: {data}\n- Horário: {horario}\n- Voucher: *{codigo}*'
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const snap = await getDoc(doc(db, 'system_settings', 'whatsapp_config'));
        if (snap.exists()) {
          setConfig(prev => ({ ...prev, ...snap.data() }));
        }
      } catch (err) {
         console.error('Falha ao buscar config do WhatsApp', err);
      } finally {
        setLoading(false);
      }
    };
    fetchConfig();
  }, []);

  return { config, loading };
}
