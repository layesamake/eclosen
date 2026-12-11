module.exports = ({ env }) => {
  const provider = env('MEDIA_PROVIDER', 'local');
  const limits = { sizeLimit: 4 * 1024 * 1024, breakpoints: { large: 960, medium: 640, small: 360 } };
  if (provider === 'local') return { upload: { config: limits } };
  if (provider !== 'cloudinary') throw new Error('MEDIA_PROVIDER doit valoir local ou cloudinary.');

  const cloud_name = env('CLOUDINARY_NAME');
  const api_key = env('CLOUDINARY_KEY');
  const api_secret = env('CLOUDINARY_SECRET');
  if (!cloud_name || !api_key || !api_secret) throw new Error('Configuration Cloudinary incomplète.');

  return {
    upload: {
      config: {
        provider: 'cloudinary',
        providerOptions: { cloud_name, api_key, api_secret },
        actionOptions: { upload: {}, uploadStream: {}, delete: {} },
        ...limits,
      },
    },
  };
};
