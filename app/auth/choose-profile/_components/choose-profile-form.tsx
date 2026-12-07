'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { isAxiosError } from 'axios';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/app/_components/ui/button';
import { Checkbox } from '@/app/_components/ui/checkbox';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/app/_components/ui/field';
import { Input } from '@/app/_components/ui/input';
import type { ProfileType } from '@/app/_entities/auth';
import { hasApiFieldError } from '@/app/_lib/api/api-errors';
import { reportError } from '@/app/_lib/error-reporting';
import { withRedirect } from '@/app/_lib/safe-redirect';
import { chooseProfileSchema, ChooseProfileFormData } from '../_config/choose-profile-schema';
import { RegisterProfilesResult, useRegisterProfiles } from '../_hooks/use-register-profiles';

type ApiError = 'session' | 'tooMany' | 'generic';

const API_ERROR_MESSAGES: Record<ApiError, string> = {
  session: 'Sua sessão terminou. Entre de novo.',
  tooMany: 'Muitas tentativas. Aguarde antes de tentar novamente.',
  generic: 'Não conseguimos criar o perfil. Tente novamente.',
};

const NAME_TAKEN_MESSAGE = 'Este nome já está em uso. Escolha outro.';

const PROFILE_OPTIONS: Record<
  ProfileType,
  { label: string; description: string; nameLabel: string; autoComplete: string; created: string }
> = {
  USER: {
    label: 'Quero adotar',
    description: 'Para quem procura um pet para adotar.',
    nameLabel: 'Como quer ser chamado',
    autoComplete: 'nickname',
    created: 'O perfil de adotante já foi criado.',
  },
  SHELTER: {
    label: 'Sou um abrigo',
    description:
      'Para abrigos, ONGs e protetores que colocam pets para adoção. Sozinho, este perfil não pede adoção.',
    nameLabel: 'Nome do abrigo',
    autoComplete: 'organization',
    created: 'O perfil de abrigo já foi criado.',
  },
};

interface ChooseProfileFormProps {
  accountId: string;
  types: ProfileType[];
  redirectTo: string;
}

export default function ChooseProfileForm({ accountId, types, redirectTo }: ChooseProfileFormProps) {
  const router = useRouter();
  const [offered, setOffered] = useState(types);
  const [alreadyCreated, setAlreadyCreated] = useState<ProfileType[]>([]);
  const [apiError, setApiError] = useState<ApiError | null>(null);
  const [finished, setFinished] = useState(false);
  const submittingRef = useRef(false);

  const { mutate: saveProfiles, isPending } = useRegisterProfiles();

  const {
    control,
    register,
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    trigger,
    getFieldState,
    getValues,
    formState: { errors, isValid },
  } = useForm<ChooseProfileFormData>({
    mode: 'onTouched',
    resolver: zodResolver(chooseProfileSchema),
    defaultValues: {
      types: types.length === 1 ? types : [],
      names: { USER: '', SHELTER: '' },
    },
  });

  const locked = isPending || finished;

  function clearApiError() {
    if (apiError) setApiError(null);
  }

  function recheckShelterName() {
    const { isTouched, error } = getFieldState('names.SHELTER');
    if (isTouched && error?.type !== 'server') void trigger('names.SHELTER');
  }

  function handleResult(result: RegisterProfilesResult) {
    if (result.kind === 'done') {
      const total = result.created.length + result.existing.length;
      toast.success(total === 1 ? 'Perfil criado.' : 'Perfis criados.', {
        id: 'choose-profile-success',
      });
      setFinished(true);
      router.replace(redirectTo);
      return;
    }

    submittingRef.current = false;
    if (result.kind === 'session-ended') {
      setApiError('session');
      return;
    }

    const saved = [...result.created, ...result.existing];
    if (saved.length > 0) {
      setOffered((current) => current.filter((type) => !saved.includes(type)));
      setValue('types', getValues('types').filter((type) => !saved.includes(type)));
      setAlreadyCreated((current) => [...current, ...saved]);
    }

    const { error, failed } = result;
    const status = isAxiosError(error) ? error.response?.status : undefined;
    if (status === 400 && hasApiFieldError(error, 'name')) {
      setError(`names.${failed}`, { type: 'server', message: NAME_TAKEN_MESSAGE });
    } else if (status === 401 || status === 403) {
      setApiError('session');
    } else if (status === 429) {
      setApiError('tooMany');
    } else {
      reportError(error, { source: 'ChooseProfileForm', status });
      setApiError('generic');
    }
  }

  function handleUnexpected(error: Error) {
    submittingRef.current = false;
    reportError(error, { source: 'ChooseProfileForm', status: undefined });
    setApiError('generic');
  }

  function handleSave(data: ChooseProfileFormData) {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setApiError(null);

    const profiles = offered
      .filter((type) => data.types.includes(type))
      .map((profileType) => ({ profileType, name: data.names[profileType] ?? '' }));

    saveProfiles(
      { accountId, profiles },
      { onSuccess: handleResult, onError: handleUnexpected }
    );
  }

  return (
    <div className='flex w-full max-w-[467px] flex-col items-center text-center lg:items-start lg:text-left'>
      <h1 className='text-2xl font-bold text-brand-600 sm:text-3xl'>
        Como você vai usar o Buddy?
      </h1>
      <p className='mt-2 text-content-300'>
        {offered.length === 1
          ? 'Dê um nome ao seu perfil.'
          : 'Marque uma opção ou as duas, e dê um nome a cada perfil.'}
      </p>

      <form
        noValidate
        onSubmit={handleSubmit(handleSave)}
        className='mt-8 flex w-full flex-col gap-8 text-left [&>*:has([data-slot=field-error])]:-mb-4'
      >
        <div className='flex flex-col gap-2'>
          <Controller
            name='types'
            control={control}
            render={({ field }) => (
              <FieldSet className='gap-6'>
                <FieldLegend className='sr-only'>Tipo de perfil</FieldLegend>
                {offered.map((type) => {
                  const option = PROFILE_OPTIONS[type];
                  const checked = field.value.includes(type);
                  const nameError = errors.names?.[type]?.message;
                  const nameRegister = register(`names.${type}`, {
                    onChange: type === 'USER' ? recheckShelterName : undefined,
                  });

                  return (
                    <div key={type} className='flex flex-col gap-4'>
                      <Field orientation='horizontal'>
                        <Checkbox
                          id={`profile-type-${type}`}
                          checked={checked}
                          disabled={locked}
                          aria-describedby={`profile-type-${type}-description`}
                          className='mt-1'
                          onBlur={field.onBlur}
                          onCheckedChange={(value) => {
                            clearApiError();
                            const next = offered.filter((item) =>
                              item === type ? value === true : field.value.includes(item)
                            );
                            field.onChange(next);
                            void trigger('types');
                            if (value !== true) clearErrors(`names.${type}`);
                            if (type === 'USER') recheckShelterName();
                          }}
                        />
                        <FieldContent>
                          <FieldLabel
                            htmlFor={`profile-type-${type}`}
                            className='cursor-pointer text-base font-semibold'
                          >
                            {option.label}
                          </FieldLabel>
                          <FieldDescription
                            id={`profile-type-${type}-description`}
                            className='text-content-300'
                          >
                            {option.description}
                          </FieldDescription>
                        </FieldContent>
                      </Field>

                      {checked && (
                        <Field>
                          <FieldLabel htmlFor={`profile-name-${type}`}>{option.nameLabel}</FieldLabel>
                          <Input
                            id={`profile-name-${type}`}
                            type='text'
                            autoComplete={option.autoComplete}
                            disabled={locked}
                            aria-invalid={!!nameError}
                            aria-describedby={
                              nameError ? `profile-name-${type}-error` : undefined
                            }
                            {...nameRegister}
                            onChange={(e) => {
                              clearApiError();
                              return nameRegister.onChange(e);
                            }}
                          />
                          <FieldError id={`profile-name-${type}-error`}>{nameError}</FieldError>
                        </Field>
                      )}
                    </div>
                  );
                })}
              </FieldSet>
            )}
          />
          <FieldError>{errors.types?.message}</FieldError>
        </div>

        {(alreadyCreated.length > 0 || apiError) && (
          <div className='flex flex-col gap-2'>
            {alreadyCreated.length > 0 && (
              <p className='text-center text-sm text-content-300 lg:text-left' role='status'>
                {alreadyCreated.map((type) => PROFILE_OPTIONS[type].created).join(' ')}
              </p>
            )}
            {apiError && (
              <p
                className='text-center text-sm text-error lg:text-left'
                role='alert'
                aria-live='polite'
              >
                {API_ERROR_MESSAGES[apiError]}
                {apiError === 'session' && (
                  <>
                    {' '}
                    <Link
                      href={withRedirect('/auth/login', redirectTo)}
                      replace
                      className='font-semibold underline'
                    >
                      Entrar
                    </Link>
                  </>
                )}
              </p>
            )}
          </div>
        )}

        <div className='flex flex-col items-center justify-center gap-4 lg:flex-row'>
          <Button
            type='submit'
            className='w-full xl:w-40'
            isLoading={isPending}
            disabled={!isValid || locked}
          >
            Criar perfil
          </Button>
          <Button
            type='button'
            variant='outline'
            className='w-full xl:w-72'
            disabled={locked}
            onClick={() => router.replace(redirectTo)}
          >
            Agora não
          </Button>
        </div>
      </form>
    </div>
  );
}
