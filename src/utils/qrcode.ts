export const generateQRCode = (data: string): string => {
  // Generate a unique QR code identifier
  return `QR-${Date.now()}-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;
};

export const generateQRCodeDataURL = async (text: string): Promise<string> => {
  // For production, use a library like qrcode
  // For now, return a placeholder data URL
  return `data:image/svg+xml,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
      <rect width="200" height="200" fill="white"/>
      <text x="100" y="100" text-anchor="middle" font-size="12" fill="black">${text}</text>
    </svg>
  `)}`;
};