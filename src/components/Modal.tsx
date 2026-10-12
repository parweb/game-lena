import type { ReactNode } from "react";
import { useModalBehavior } from "../hooks/useModalBehavior";

interface ModalProps {
  // id de l'élément qui titre la fenêtre
  labelledBy: string;
  // Fermeture par Échap
  onClose: () => void;
  className: string;
  children: ReactNode;
}

// Fenêtre modale accessible : rôle dialog, focus piégé, fermeture par Échap
export function Modal({
  labelledBy,
  onClose,
  className,
  children,
}: ModalProps) {
  const modalRef = useModalBehavior(onClose);

  return (
    <div
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      tabIndex={-1}
      className={className}
    >
      {children}
    </div>
  );
}
