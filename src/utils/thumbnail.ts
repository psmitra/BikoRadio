export interface Cover { preview: string; file: File }

/** Reads an image file and shrinks it (max 640px wide, JPEG) so the upload is small. */
export function readThumbnail(file: File): Promise<Cover> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, 640 / img.width)
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      const preview = canvas.toDataURL('image/jpeg', 0.82)
      canvas.toBlob((blob) => (blob ? resolve({ preview, file: new File([blob], 'cover.jpg', { type: 'image/jpeg' }) }) : reject(new Error('bad image'))), 'image/jpeg', 0.82)
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('bad image')) }
    img.src = url
  })
}
