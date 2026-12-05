'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  Envelope,
  PaperPlaneRight,
  User,
} from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/app/_components/ui/button';
import { Field, FieldError } from '@/app/_components/ui/field';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/app/_components/ui/input-group';
import { Textarea } from '@/app/_components/ui/textarea';
import { useForm } from 'react-hook-form';
import { string, z } from 'zod';

interface AdoptionFormProps {
  petId: string;
}

const adoptionSchema = z.object({
  id: string(),
  name: string().min(4, 'O nome deve ter pelo menos 4 caracteres'),
  email: string().email('Insira um email válido'),
  message: string().min(10, 'A mensagem deve ter pelo menos 10 caracteres'),
});

type AdoptionData = z.infer<typeof adoptionSchema>;

export default function PetAdoptionForm({ petId }: AdoptionFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isLoading, isValid },
  } = useForm<AdoptionData>({
    mode: 'all',
    criteriaMode: 'all',
    resolver: zodResolver(adoptionSchema),
  });

  function handleAdoption(_data: AdoptionData) {
    // TODO: Implement adoption form submission
  }
  return (
    <form
      onSubmit={handleSubmit(handleAdoption)}
      className='mt-8 flex w-full max-w-[467px] flex-col gap-4 lg:gap-8 lg:[&>*:has([data-slot=field-error])]:-mb-4'
    >
      <input id='id' type='hidden' value={petId} {...register('id')} />

      <Field className='w-full max-w-[467px]'>
        <InputGroup>
          <InputGroupAddon>
            <User size={28} className='text-content-200/75' />
          </InputGroupAddon>
          <InputGroupInput
            id='name'
            placeholder='Nome'
            type='text'
            {...register('name')}
            aria-invalid={!!errors.name?.message}
          />
        </InputGroup>
        <FieldError>{errors.name?.message}</FieldError>
      </Field>

      <Field className='w-full max-w-[467px]'>
        <InputGroup>
          <InputGroupAddon>
            <Envelope size={28} className='text-content-200/75' />
          </InputGroupAddon>
          <InputGroupInput
            id='email'
            placeholder='Email'
            type='email'
            {...register('email')}
            aria-invalid={!!errors.email?.message}
          />
        </InputGroup>
        <FieldError>{errors.email?.message}</FieldError>
      </Field>
      <Field>
        <Textarea
          id='message'
          placeholder='Mensagem'
          aria-invalid={!!errors.message?.message}
          {...register('message')}
        />
        <FieldError>{errors.message?.message}</FieldError>
      </Field>

      <Button
        type='submit'
        aria-label='Enviar solicitação'
        className='w-full lg:w-72'
        isLoading={isLoading}
        disabled={!isValid}
      >
        <PaperPlaneRight size={24} />
        Enviar solicitação
      </Button>
    </form>
  );
}
