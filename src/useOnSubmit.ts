import { useState, useCallback } from 'react';

const DEFAULT_ENDPOINT = 'https://onsubmit.dev/f';

export interface UseOnSubmitOptions {
  formId: string;
  endpoint?: string;
  onSuccess?: (data: unknown) => void;
  onError?: (error: unknown) => void;
}

export interface UseOnSubmitResult {
  handleSubmit: (e: React.FormEvent<HTMLFormElement>) => Promise<void>;
  isLoading: boolean;
  isSuccess: boolean;
  error: string | null;
  data: unknown;
  reset: () => void;
}

export function useOnSubmit({
  formId,
  endpoint = DEFAULT_ENDPOINT,
  onSuccess,
  onError,
}: UseOnSubmitOptions): UseOnSubmitResult {
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<unknown>(null);

  const reset = useCallback(() => {
    setIsLoading(false);
    setIsSuccess(false);
    setError(null);
    setData(null);
  }, []);

  const handleSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const form = e.currentTarget;

      setIsLoading(true);
      setError(null);

      const url = `${endpoint}/${formId}`;
      const formData = new FormData(form);
      const hasFiles = [...formData.values()].some(
        (v) => v instanceof File && v.size > 0,
      );

      try {
        const res = await fetch(url, {
          method: 'POST',
          ...(hasFiles
            ? { body: formData }
            : {
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(Object.fromEntries(formData)),
              }),
        });

        const responseData = await res.json();
        setData(responseData);

        if (responseData.redirect) {
          window.location.href = responseData.redirect;
          return;
        }

        if (res.ok) {
          setIsSuccess(true);
          onSuccess?.(responseData);
        } else {
          const errorMessage =
            responseData.error ?? 'Submission failed. Please try again.';
          setError(errorMessage);
          onError?.(responseData);
        }
      } catch (err) {
        setError('Network error. Please try again.');
        onError?.(err);
      } finally {
        setIsLoading(false);
      }
    },
    [formId, endpoint, onSuccess, onError],
  );

  return { handleSubmit, isLoading, isSuccess, error, data, reset };
}
