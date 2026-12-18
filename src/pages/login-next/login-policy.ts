/** Deployment policy can disable registration, but never override a server denial. */
export function isRegistrationEnabled(
  config?: { registerEnabled?: unknown },
  deploymentSetting = import.meta.env.VITE_ENABLE_REGISTER,
): boolean {
  const allowedByDeployment =
    deploymentSetting === undefined ||
    deploymentSetting === 'true' ||
    deploymentSetting === '1';
  return (
    allowedByDeployment &&
    (config?.registerEnabled === 1 || config?.registerEnabled === true)
  );
}
