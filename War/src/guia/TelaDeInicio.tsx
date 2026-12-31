/** Para o iPhone, onde o Safari não tem tela cheia: pelo ícone, abre sem as barras. */
export function TelaDeInicio({ fechar }: { fechar: () => void }) {
  return (
    <div className="fundo" onClick={fechar}>
      <div
        className="passos"
        role="dialog"
        aria-modal="true"
        aria-label="Adicionar à Tela de Início"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.key === 'Escape' && fechar()}
      >
        <h2>Abrir em tela cheia</h2>
        <ol>
          <li>
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <path d="M16 20h-4v20h24V20h-4M24 30V7M17 13l7-7 7 7" />
            </svg>
            <span>
              Toque em <b>Compartilhar</b>. Se não aparecer, toque antes em <b>•••</b>
            </span>
          </li>
          <li>
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <rect x="8" y="8" width="32" height="32" rx="8" />
              <path d="M24 16v16M16 24h16" />
            </svg>
            <span>
              Escolha <b>Adicionar à Tela de Início</b> e abra o guia pelo ícone
            </span>
          </li>
        </ol>
        <button autoFocus onClick={fechar}>
          Entendi
        </button>
      </div>
    </div>
  )
}
