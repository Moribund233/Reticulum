import { post } from '@/utils/request'

/**
 * 上传图片
 * @param file - 图片文件
 * @returns Promise<{ url: string; filename: string; size: number; mimetype: string }>
 */
export function uploadImage(file: File): Promise<{
  success: boolean
  data: {
    url: string
    filename: string
    size: number
    mimetype: string
  }
  timestamp: string
}> {
  const formData = new FormData()
  formData.append('file', file)

  return post('/upload/image', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}

/**
 * 批量上传图片
 * @param files - 图片文件数组
 * @returns Promise<{ url: string; filename: string; size: number; mimetype: string }[]>
 */
export function uploadImages(files: File[]): Promise<{
  success: boolean
  data: Array<{
    url: string
    filename: string
    size: number
    mimetype: string
  }>
  errors?: Array<{
    filename: string
    error: string
  }>
  timestamp: string
}> {
  const formData = new FormData()
  files.forEach(file => {
    formData.append('files', file)
  })

  return post('/upload/images', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}
