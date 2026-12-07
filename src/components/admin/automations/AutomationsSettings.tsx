import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, auth } from '../../../lib/firebase';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';

export function AutomationsSettings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  const [formData, setFormData] = useState({
    emailSenderName: 'Upgrade Club',
    emailSenderAddress: '',
    emailCopyTo: '',
    emailCopyToEnable: true,
    accountType: 'smtp',
    smtp_host: 'smtp.gmail.com',
    smtp_port: 587,
    smtp_secure: false,
    smtp_user: '',
    smtp_password: '',
    dailyLimit: 500,
    limitSafe: 450,
    limitPause: true,
    limitAlert: true,
    gmail_access_token: '',
    gmail_authenticated_email: '',
    gmail_client_id: '',
    gmail_client_secret: '',
    gmail_refresh_token: '',
    last_gmail_audit_status: '',
    last_gmail_audit_timestamp: 0,
    last_gmail_audit_messageId: '',
    last_gmail_audit_recipient: '',
    last_gmail_audit_error: '',
  });

  const [googleConnected, setGoogleConnected] = useState(false);
  const [authenticatedEmail, setAuthenticatedEmail] = useState('');
  const [auditing, setAuditing] = useState(false);
  const [auditResult, setAuditResult] = useState<any>(null);

  useEffect(() => {
    // Verificar se voltou do Google OAuth com sucesso
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('success') === 'google_connected') {
      setSuccessMsg('Conta Google vinculada com Refresh Token permanente com sucesso!');
      // Limpar parâmetros da URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const { adminGet } = await import('../../../utils/adminApi');
        const data = await adminGet('crm_config', 'settings');
        const smtpData = await adminGet('admin_config', 'smtp');

        setFormData(prev => {
          const updated = { ...prev };
          if (data) {
            updated.emailSenderName = data.emailSenderName ?? prev.emailSenderName;
            updated.emailSenderAddress = data.emailSenderAddress ?? prev.emailSenderAddress;
            updated.emailCopyTo = data.emailCopyTo ?? prev.emailCopyTo;
            updated.emailCopyToEnable = data.emailCopyToEnable ?? prev.emailCopyToEnable;
            updated.dailyLimit = data.dailyLimit ?? prev.dailyLimit;
            updated.limitSafe = data.limitSafe ?? prev.limitSafe;
            updated.limitPause = data.limitPause ?? prev.limitPause;
            updated.limitAlert = data.limitAlert ?? prev.limitAlert;
          }
          if (smtpData) {
            updated.smtp_host = smtpData.host ?? prev.smtp_host;
            updated.smtp_port = smtpData.port ?? prev.smtp_port;
            updated.smtp_secure = smtpData.secure ?? prev.smtp_secure;
            updated.smtp_user = smtpData.user ?? prev.smtp_user;
            updated.smtp_password = smtpData.pass ?? prev.smtp_password;
            if (smtpData.from) {
              updated.emailSenderAddress = smtpData.from;
            }
            if (smtpData.fromName) {
              updated.emailSenderName = smtpData.fromName;
            }
          } else if (data) {
            updated.smtp_password = data.smtp_password || prev.smtp_password;
          }
          return updated;
        });

        if (data && data.gmail_access_token) {
          setGoogleConnected(true);
          setAuthenticatedEmail(data.gmail_authenticated_email || '');
        }
      } catch (err: any) {
        console.error('Fetch settings err:', err);
        setError('Falha ao baixar configurações do banco de dados.');
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleConnectGoogle = async () => {
    setSaving(true);
    setError('');
    setSuccessMsg('');
    try {
      const response = await fetch('/api/admin/auth/google/url');
      const data = await response.json();
      if (!response.ok || !data.url) {
        let errorMsg = data.error || 'Erro ao gerar URL de autorização.';
        if (data.instruction) {
          errorMsg += `\n\nINSTRUÇÃO:\n${data.instruction}\n\nDIAGNÓSTICO:\nGMAIL_CLIENT_ID presente: ${data.diagnostic?.gmail_client_id_present ? 'sim' : 'não'}\nGMAIL_CLIENT_SECRET presente: ${data.diagnostic?.gmail_client_secret_present ? 'sim' : 'não'}\nAmbiente Node: ${data.diagnostic?.node_env}\nAmbiente Vercel: ${data.diagnostic?.vercel_env}`;
        }
        throw new Error(errorMsg);
      }
      window.location.href = data.url;
    } catch (err: any) {
      setError(`Erro ao iniciar conexão: ${err.message}`);
      setSaving(false);
    }
  };

  const handleDisconnectGoogle = async () => {
    if (!window.confirm('Tem certeza que deseja desconectar a conta atual? O envio de e-mails via Gmail deixará de funcionar até que seja reconectado.')) return;
    
    setSaving(true);
    setError('');
    setSuccessMsg('');
    try {
      const { adminSave } = await import('../../../utils/adminApi');
      const result = await adminSave('crm_config', 'settings', {
        gmail_access_token: '',
        gmail_refresh_token: '',
        gmail_authenticated_email: '',
        last_gmail_audit_status: '',
        last_gmail_audit_timestamp: 0,
        last_gmail_audit_messageId: '',
        last_gmail_audit_recipient: '',
        last_gmail_audit_error: ''
      });
      
      if (!result.success) throw new Error(result.error);
      
      setFormData(prev => ({
        ...prev,
        gmail_access_token: '',
        gmail_refresh_token: '',
        gmail_authenticated_email: '',
        last_gmail_audit_status: '',
        last_gmail_audit_timestamp: 0,
        last_gmail_audit_messageId: '',
        last_gmail_audit_recipient: '',
        last_gmail_audit_error: ''
      }));
      setGoogleConnected(false);
      setAuthenticatedEmail('');
      setAuditResult(null);
      setSuccessMsg('Conta desconectada com sucesso. Você pode reconectar agora.');
    } catch (err: any) {
      setError(`Erro ao desconectar: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleRunAudit = async () => {
    setAuditing(true);
    setError('');
    setSuccessMsg('');
    setAuditResult(null);
    try {
      const response = await fetch('/api/admin/gmail/audit');
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Erro ao realizar auditoria completa da integração de e-mails.');
      }
      setAuditResult(data.audit);
      
      if (data.audit?.step5_test_send?.success) {
        setFormData(prev => ({
          ...prev,
          last_gmail_audit_status: 'SUCCESS',
          last_gmail_audit_timestamp: Date.now(),
          last_gmail_audit_messageId: data.audit.step5_test_send.messageId,
          last_gmail_audit_recipient: "ocristianogarcia@gmail.com",
          last_gmail_audit_error: ''
        }));
      }

      setSuccessMsg('Auditoria da API Gmail realizada com sucesso! Confira o relatório detalhado logo abaixo.');
    } catch (err: any) {
      console.error('[AUDIT FRONTEND ERROR]:', err);
      setError(`Falha na Auditoria: ${err.message}`);
    } finally {
      setAuditing(false);
    }
  };

  const handleTestConnection = async () => {
    setSaving(true);
    setError('');
    setSuccessMsg('');
    try {
      if (!formData.smtp_host || !formData.smtp_user || !formData.smtp_password) {
        throw new Error('Preencha Host, Usuário/E-mail e Senha para testar.');
      }
      const response = await fetch('/api/admin/smtp/test-connection', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          adminUsername: sessionStorage.getItem('adminUsername'),
          adminPassword: sessionStorage.getItem('adminPassword'),
          host: formData.smtp_host,
          port: formData.smtp_port,
          secure: formData.smtp_secure,
          user: formData.smtp_user,
          pass: formData.smtp_password
        })
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Erro na conexão de teste.');
      }
      setSuccessMsg(data.message || 'Conexão com servidor SMTP realizada com sucesso!');
    } catch (err: any) {
      setError(`Falha ao atestar conexão SMTP: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleSendTestEmail = async () => {
    setError('');
    setSuccessMsg('');
    try {
      const targetEmail = prompt('Digite o e-mail de destino do teste:', formData.emailSenderAddress);
      if (!targetEmail) return;

      setSaving(true);
      const testResponse = await fetch('/api/admin/automations/send-test-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          adminUsername: sessionStorage.getItem('adminUsername'),
          adminPassword: sessionStorage.getItem('adminPassword'),
          host: formData.smtp_host,
          port: formData.smtp_port,
          secure: formData.smtp_secure,
          user: formData.smtp_user,
          smtpPassword: formData.smtp_password,
          fromName: formData.emailSenderName,
          fromEmail: formData.emailSenderAddress,
          toEmail: targetEmail,
          subject: 'E-mail de Teste: Conectado com Sucesso',
          htmlContent: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #d10a0a; border-radius: 8px; background-color: #0c0c0c; color: #ffffff;">
              <h2 style="color: #3b4cff; text-transform: uppercase; font-size: 20px; border-bottom: 2px solid #d10a0a; padding-bottom: 10px;">UPGRADE CLUB</h2>
              <p style="font-size: 16px; line-height: 1.5; color: #fdfdfd;">Olá!</p>
              <p style="font-size: 14px; line-height: 1.5; color: #cccccc;">Este é um e-mail de teste real enviado através de SMTP no <strong>Upgrade Club</strong>.</p>
              <p style="font-size: 14px; line-height: 1.5; color: #cccccc;">Data e Hora de Envio: <strong>${new Date().toLocaleString('pt-BR')}</strong></p>
              <div style="margin-top: 30px; text-align: center; border-top: 1px solid #222; padding-top: 15px;">
                <span style="font-size: 12px; color: #555555;">Upgrade Club, Workspace Automations Module</span>
              </div>
            </div>
          `
        })
      });

      const resData = await testResponse.json();
      if (!testResponse.ok) {
        throw new Error(resData.error || 'Erro desconhecido ao tentar enviar e-mail de teste.');
      }

      setSuccessMsg('E-mail de teste real enviado com sucesso! Verifique a sua caixa de entrada.');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveConfigs = async () => {
    setSaving(true);
    setError('');
    setSuccessMsg('');
    try {
      const { adminSave } = await import('../../../utils/adminApi');
      const resultCrm = await adminSave('crm_config', 'settings', {
        emailSenderName: formData.emailSenderName,
        emailSenderAddress: formData.emailSenderAddress,
        emailCopyTo: formData.emailCopyTo,
        emailCopyToEnable: formData.emailCopyToEnable,
        accountType: 'smtp',
        smtp_password: formData.smtp_password || '',
        dailyLimit: Number(formData.dailyLimit),
        limitSafe: Number(formData.limitSafe),
        limitPause: formData.limitPause,
        limitAlert: formData.limitAlert
      });
      if (!resultCrm.success) throw new Error(resultCrm.error);

      const resultSmtp = await adminSave('admin_config', 'smtp', {
        host: formData.smtp_host,
        port: Number(formData.smtp_port),
        secure: formData.smtp_secure,
        user: formData.smtp_user,
        pass: formData.smtp_password,
        from: formData.emailSenderAddress,
        fromName: formData.emailSenderName
      });
      if (!resultSmtp.success) throw new Error(resultSmtp.error);

      setSuccessMsg('Configurações SMTP e Gerais salvas com sucesso!');
    } catch (err: any) {
      setError(`Erro ao salvar configurações: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="text-center text-gray-500 py-6 font-barlow">Carregando configurações...</div>;
  }

  return (
    <div className="space-y-8 animate-in slide-in-from-bottom-4 max-w-4xl">
      {error && (
        <div className="bg-red-500/10 text-red-500 border border-red-500/20 p-4 font-barlow text-sm rounded whitespace-pre-wrap">
          {error}
        </div>
      )}
      
      {successMsg && (
        <div className="bg-green-500/10 text-green-500 border border-green-500/20 p-4 font-barlow text-sm rounded">
          {successMsg}
        </div>
      )}

            <div className="bg-[#0A0A0A] border border-white/10 p-6">
        <h3 className="font-oswald uppercase text-[#d10a0a] tracking-widest mb-2 border-b border-white/10 pb-2">
          Remetente Principal
        </h3>
        <p className="text-sm text-gray-400 mb-6 font-barlow">
          Configure a conta de e-mail que fará os disparos automatizados.
        </p>

        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Nome do Remetente</label>
              <input 
                type="text" 
                value={formData.emailSenderName}
                onChange={e => setFormData(prev => ({ ...prev, emailSenderName: e.target.value }))}
                className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#d10a0a] outline-none font-barlow" 
                placeholder="Upgrade Club" 
              />
            </div>
            <div>
              <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">E-mail Remetente</label>
              <input 
                type="email" 
                value={formData.emailSenderAddress}
                onChange={e => setFormData(prev => ({ ...prev, emailSenderAddress: e.target.value }))}
                className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#d10a0a] outline-none font-barlow" 
                placeholder="contato@upgradeclub.com.br" 
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
            <div>
              <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Servidor SMTP Host</label>
              <input 
                type="text" 
                value={formData.smtp_host}
                onChange={e => setFormData(prev => ({ ...prev, smtp_host: e.target.value }))}
                className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#d10a0a] outline-none font-barlow" 
                placeholder="smtp.gmail.com" 
              />
            </div>
            <div>
              <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Porta SMTP</label>
              <input 
                type="number" 
                value={formData.smtp_port}
                onChange={e => setFormData(prev => ({ ...prev, smtp_port: Number(e.target.value) }))}
                className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#d10a0a] outline-none font-barlow" 
                placeholder="587" 
              />
            </div>
            <div>
              <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Usuário SMTP</label>
              <input 
                type="text" 
                value={formData.smtp_user}
                onChange={e => setFormData(prev => ({ ...prev, smtp_user: e.target.value }))}
                className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#d10a0a] outline-none font-barlow" 
                placeholder="exemplo@gmail.com" 
              />
            </div>
          </div>
          <div className="flex items-center gap-3 mt-2">
            <input 
              type="checkbox" 
              id="smtp_secure" 
              checked={formData.smtp_secure}
              onChange={e => setFormData(prev => ({ ...prev, smtp_secure: e.target.checked }))}
              className="w-4 h-4 accent-[#d10a0a] cursor-pointer" 
            />
            <label htmlFor="smtp_secure" className="text-sm text-gray-300 cursor-pointer">Usar Conexão Segura (SSL/TLS ativo na porta 465)</label>
          </div>

          <div className="mt-6">
            <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Senha / Token SMTP</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={formData.smtp_password}
                onChange={e => setFormData(prev => ({ ...prev, smtp_password: e.target.value }))}
                className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#d10a0a] outline-none font-barlow pr-12"
                placeholder="xxxx xxxx xxxx xxxx"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
              >
                {showPassword ? (
                  <i className="ph ph-eye-slash text-xl"></i>
                ) : (
                  <i className="ph ph-eye text-xl"></i>
                )}
              </button>
            </div>
            <div className="text-gray-500 text-xs mt-3 leading-relaxed">
              <strong>Como gerar essa senha:</strong>
              <ol className="list-decimal ml-4 mt-2 space-y-1">
                <li>Acesse sua Conta do Google e vá em <strong>Segurança</strong>.</li>
                <li>Certifique-se de que a <strong>Verificação em duas etapas</strong> esteja <strong>Ativada</strong>.</li>
                <li>Na barra de pesquisa no topo das configurações da Conta do Google, pesquise por <strong>Senhas de app</strong> (ou "App passwords").</li>
                <li>Crie uma nova senha com o nome "Sistema Upgrade Club". O Google gerará uma senha de 16 letras.</li>
                <li>Copie e cole essa senha no campo acima (sem espaços).</li>
              </ol>
            </div>
          </div>
          
          <div className="flex flex-wrap gap-4 pt-6 border-t border-white/5 w-full mt-4">
            <button 
              type="button"
              disabled={saving}
              onClick={handleTestConnection}
              className="bg-[#d10a0a] text-white px-6 py-2 font-oswald tracking-widest uppercase text-sm hover:bg-[#b00808] transition-colors cursor-pointer"
            >
               Atestar Conexão
             </button>
            <button 
              type="button"
              disabled={saving}
              onClick={handleSendTestEmail}
              className="border border-white/20 px-6 py-2 font-oswald tracking-widest uppercase text-sm hover:bg-white/10 transition-colors cursor-pointer"
            >
               Enviar Teste
             </button>
          </div>
        </div>
      </div>

      <div className="bg-[#0A0A0A] border border-white/10 p-6">
        <h3 className="font-oswald uppercase text-[#d10a0a] tracking-widest mb-2 border-b border-white/10 pb-2">
          E-mail Secundário / Cópias Internas
        </h3>
        <div className="space-y-4 mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">E-mail de Cópia</label>
              <input 
                type="email" 
                value={formData.emailCopyTo}
                onChange={e => setFormData(prev => ({ ...prev, emailCopyTo: e.target.value }))}
                className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#d10a0a] outline-none font-barlow" 
                placeholder="admin@upgradeclub.com.br" 
              />
            </div>
          </div>
          
          <div className="flex items-center gap-3">
             <input 
              type="checkbox" 
              id="cc_enable" 
              checked={formData.emailCopyToEnable}
              onChange={e => setFormData(prev => ({ ...prev, emailCopyToEnable: e.target.checked }))}
              className="w-4 h-4 accent-[#d10a0a] cursor-pointer" 
             />
             <label htmlFor="cc_enable" className="text-sm text-gray-300 cursor-pointer">Ativar cópia automática padrão para todos os fluxos configurados (como CCO)</label>
          </div>
        </div>
      </div>

      <div className="bg-[#0A0A0A] border border-white/10 p-6">
        <h3 className="font-oswald uppercase text-[#d10a0a] tracking-widest mb-2 border-b border-white/10 pb-2">
          Controle de Prazos e Limites (Anti-Spam)
        </h3>
        <p className="text-sm text-gray-400 mb-6 font-barlow">
          Mantenha a segurança da sua conta e evite bloqueios configurando limites diários.
        </p>
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Limite Diário (Máx)</label>
              <input 
                type="number" 
                value={formData.dailyLimit}
                onChange={e => setFormData(prev => ({ ...prev, dailyLimit: Number(e.target.value) }))}
                className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#d10a0a] outline-none font-barlow" 
              />
            </div>
            <div>
              <label className="block text-gray-400 font-oswald uppercase text-xs mb-2 tracking-widest">Limite Alerta Seguro</label>
              <input 
                type="number" 
                value={formData.limitSafe}
                onChange={e => setFormData(prev => ({ ...prev, limitSafe: Number(e.target.value) }))}
                className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#d10a0a] outline-none font-barlow" 
              />
            </div>
          </div>

          <div className="space-y-2 pt-2">
             <div className="flex items-center gap-3">
                <input 
                  type="checkbox" 
                  id="limit_pause" 
                  checked={formData.limitPause}
                  onChange={e => setFormData(prev => ({ ...prev, limitPause: e.target.checked }))}
                  className="w-4 h-4 accent-[#d10a0a] cursor-pointer" 
                />
                <label htmlFor="limit_pause" className="text-sm text-gray-300 cursor-pointer">Pausar envios e manter na fila ao atingir limite seguro (Evita bloqueio do Gmail)</label>
             </div>
             <div className="flex items-center gap-3">
                <input 
                  type="checkbox" 
                  id="limit_alert" 
                  checked={formData.limitAlert}
                  onChange={e => setFormData(prev => ({ ...prev, limitAlert: e.target.checked }))}
                  className="w-4 h-4 accent-[#d10a0a] cursor-pointer" 
                />
                <label htmlFor="limit_alert" className="text-sm text-gray-300 cursor-pointer">Enviar aviso para cópia interna ao atingir 80% do limite de disparo</label>
             </div>
          </div>
        </div>
      </div>
      
      <div className="flex justify-end pt-4">
         <button 
          type="button"
          disabled={saving}
          onClick={handleSaveConfigs}
          className="bg-[#d10a0a] text-white px-8 py-3 font-oswald tracking-widest uppercase hover:bg-[#b00808] transition-colors cursor-pointer"
         >
            {saving ? 'Gravando...' : 'Salvar Configurações Gerais'}
         </button>
      </div>
    </div>
  );
}

