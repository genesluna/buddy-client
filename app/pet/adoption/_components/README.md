# _components

## Visão geral

Formulário de pedido de adoção usado pela página `/pet/adoption`. Valida nome, email e mensagem com Zod. O envio ainda não foi implementado.

## Interface

- `PetAdoptionForm` (default, client component), props `{ petId: string }` [pet-adoption-form.tsx:PetAdoptionForm].
- Campos do schema: `id` (oculto, recebe `petId`), `name` (mínimo 4 caracteres), `email` (email válido), `message` (mínimo 10 caracteres) [pet-adoption-form.tsx:adoptionSchema].

## Invariantes

- A validação roda em todo evento (`mode: 'all'`) e o botão "Enviar solicitação" fica desabilitado enquanto o formulário é inválido [pet-adoption-form.tsx:PetAdoptionForm].
- As mensagens de erro do schema são textos da interface em português [pet-adoption-form.tsx:adoptionSchema].

## Efeitos colaterais

- Nenhum. Não há chamada de API nem gravação no envio [pet-adoption-form.tsx:handleAdoption].

## Verificação

Esta pasta não tem testes Jest (`pnpm test app/pet/adoption/_components` sai com "No tests found").

- `pnpm lint`
- `pnpm validate:architecture`
