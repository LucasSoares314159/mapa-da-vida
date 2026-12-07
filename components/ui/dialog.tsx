'use client'

import * as React from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

// Modal padrão do produto, sobre o Radix Dialog. Entrega de graça o que um
// overlay manual tem de reimplementar sempre: Esc, focus trap, retorno de foco,
// trava do scroll do body e os papéis de ARIA.
//
// Responsivo por padrão. Celular (< sm): folha presa ao rodapé, largura total,
// cantos de cima arredondados, até 92dvh (dvh acompanha a barra do navegador e o
// teclado), alça visual e safe area do iPhone. Computador (sm+): centralizado,
// 560px (sm:max-w-[560px]) — o próximo modal herda a mesma medida.
//
// Estrutura esperada do conteúdo: uma área rolável (`overflow-y-auto`) e, se
// houver ações, um DialogFooter fora dela, para os botões nunca saírem da tela.
//
// Foco: em tela de toque o foco automático é desligado — abrir o teclado junto
// com a folha cobriria metade do formulário.

const Dialog = DialogPrimitive.Root
const DialogTrigger = DialogPrimitive.Trigger
const DialogPortal = DialogPrimitive.Portal
const DialogClose = DialogPrimitive.Close

const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      'fixed inset-0 z-50 bg-mt-green-dark/50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
      className
    )}
    {...props}
  />
))
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName

const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
    /** Esconde o X do canto quando o próprio conteúdo já oferece saída */
    semBotaoFechar?: boolean
  }
>(({ className, children, semBotaoFechar, onOpenAutoFocus, ...props }, ref) => (
  <DialogPortal>
    <DialogOverlay />
    <DialogPrimitive.Content
      ref={ref}
      onOpenAutoFocus={(e) => {
        if (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) {
          e.preventDefault()
        }
        onOpenAutoFocus?.(e)
      }}
      className={cn(
        // Celular: folha no rodapé
        'fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-painel bg-white pb-[env(safe-area-inset-bottom)] shadow-mt-3',
        'data-[state=open]:slide-in-from-bottom data-[state=closed]:slide-out-to-bottom',
        // Computador: centralizado
        'sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:max-h-[85vh] sm:w-[calc(100%-2.5rem)] sm:max-w-[560px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-painel sm:pb-0',
        'sm:data-[state=open]:slide-in-from-bottom-0 sm:data-[state=closed]:slide-out-to-bottom-0',
        'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 sm:data-[state=closed]:zoom-out-95 sm:data-[state=open]:zoom-in-95',
        className
      )}
      {...props}
    >
      {/* Alça da folha: só no celular, indica que é uma camada sobre a tela */}
      <span aria-hidden className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-mt-border sm:hidden" />
      {children}
      {!semBotaoFechar && (
        <DialogPrimitive.Close
          className="absolute right-4 top-4 flex size-9 items-center justify-center rounded-full text-mt-apoio transition-colors hover:bg-mt-off-white hover:text-mt-green-dark focus:outline-none focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-mt-green-dark"
          aria-label="Fechar"
        >
          <X size={16} />
        </DialogPrimitive.Close>
      )}
    </DialogPrimitive.Content>
  </DialogPortal>
))
DialogContent.displayName = DialogPrimitive.Content.displayName

function DialogHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-col gap-1', className)} {...props} />
}

function DialogFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-col gap-2.5 pt-1', className)} {...props} />
}

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn('font-heading text-subtitulo font-medium lowercase text-mt-green-dark', className)}
    {...props}
  />
))
DialogTitle.displayName = DialogPrimitive.Title.displayName

const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn('text-[15px] text-mt-apoio', className)}
    {...props}
  />
))
DialogDescription.displayName = DialogPrimitive.Description.displayName

export {
  Dialog,
  DialogTrigger,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
}
