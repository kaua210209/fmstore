// Reduz e converte a foto para WebP antes de subir, pra loja carregar rápido no celular.
export async function optimize(file, max = 1600) {
  if (!file.type.startsWith('image/')) throw new Error('Escolha um arquivo de imagem.')
  const bmp = await createImageBitmap(file).catch(() => { throw new Error('Não consegui ler essa imagem. Tente JPG ou PNG.') })
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * k)
  c.height = Math.round(bmp.height * k)
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
  return new Promise((ok) => c.toBlob(ok, 'image/webp', 0.84))
}
