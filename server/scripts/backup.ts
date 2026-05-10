#!/usr/bin/env node
/**
 * 数据库备份脚本
 * 用于备份 SQLite 数据库到指定目录
 */

import { createClient } from '@libsql/client'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { existsSync, mkdirSync, copyFileSync, statSync } from 'node:fs'
import { readdir, unlink } from 'node:fs/promises'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

/**
 * 备份配置
 */
interface BackupConfig {
  dbPath: string
  backupDir: string
  maxBackups: number // 保留的最大备份数量
}

/**
 * 获取默认配置
 */
function getConfig(): BackupConfig {
  const dbUrl = process.env.DATABASE_URL || 'file:./data/reticulum.db'
  const dbPath = dbUrl.startsWith('file:') ? dbUrl.slice(5) : dbUrl

  return {
    dbPath: join(process.cwd(), dbPath),
    backupDir: process.env.BACKUP_DIR || join(process.cwd(), 'backups'),
    maxBackups: parseInt(process.env.MAX_BACKUPS || '7', 10)
  }
}

/**
 * 格式化日期为文件名格式
 */
function formatDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')
  return `${year}${month}${day}_${hours}${minutes}${seconds}`
}

/**
 * 获取文件大小（可读格式）
 */
function formatFileSize(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB']
  let size = bytes
  let unitIndex = 0
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024
    unitIndex++
  }
  return `${size.toFixed(2)} ${units[unitIndex]}`
}

/**
 * 清理旧备份
 */
async function cleanupOldBackups(backupDir: string, maxBackups: number): Promise<void> {
  try {
    const files = await readdir(backupDir)
    const backupFiles = files
      .filter(f => f.startsWith('reticulum_') && f.endsWith('.db'))
      .map(f => ({
        name: f,
        path: join(backupDir, f),
        time: statSync(join(backupDir, f)).mtime.getTime()
      }))
      .sort((a, b) => b.time - a.time) // 最新的在前

    if (backupFiles.length > maxBackups) {
      const toDelete = backupFiles.slice(maxBackups)
      for (const file of toDelete) {
        await unlink(file.path)
        console.log(`  已删除旧备份: ${file.name}`)
      }
    }
  } catch (error) {
    console.warn('清理旧备份时出错:', error)
  }
}

/**
 * 执行备份
 */
async function performBackup(config: BackupConfig): Promise<void> {
  console.log('========================================')
  console.log('Reticulum 数据库备份工具')
  console.log('========================================')
  console.log()

  // 检查数据库文件是否存在
  if (!existsSync(config.dbPath)) {
    console.error(`错误: 数据库文件不存在: ${config.dbPath}`)
    process.exit(1)
  }

  // 确保备份目录存在
  if (!existsSync(config.backupDir)) {
    mkdirSync(config.backupDir, { recursive: true })
    console.log(`创建备份目录: ${config.backupDir}`)
  }

  // 生成备份文件名
  const timestamp = formatDate(new Date())
  const backupFileName = `reticulum_${timestamp}.db`
  const backupPath = join(config.backupDir, backupFileName)

  console.log(`数据库路径: ${config.dbPath}`)
  console.log(`备份路径: ${backupPath}`)
  console.log()

  try {
    // 对于 SQLite 文件数据库，直接复制文件
    copyFileSync(config.dbPath, backupPath)

    const dbStats = statSync(config.dbPath)
    const backupStats = statSync(backupPath)

    console.log('备份成功!')
    console.log(`  原文件大小: ${formatFileSize(dbStats.size)}`)
    console.log(`  备份大小: ${formatFileSize(backupStats.size)}`)
    console.log(`  备份文件: ${backupFileName}`)
    console.log()

    // 清理旧备份
    await cleanupOldBackups(config.backupDir, config.maxBackups)

    // 列出所有备份
    const files = await readdir(config.backupDir)
    const backups = files
      .filter(f => f.startsWith('reticulum_') && f.endsWith('.db'))
      .sort()
      .reverse()

    console.log(`当前备份列表 (共 ${backups.length} 个):`)
    for (const file of backups.slice(0, 10)) {
      const stats = statSync(join(config.backupDir, file))
      console.log(`  - ${file} (${formatFileSize(stats.size)})`)
    }
    if (backups.length > 10) {
      console.log(`  ... 还有 ${backups.length - 10} 个备份`)
    }

    console.log()
    console.log('备份完成!')

  } catch (error) {
    console.error('备份失败:', error)
    process.exit(1)
  }
}

/**
 * 导出数据为 SQL
 */
async function exportToSQL(config: BackupConfig): Promise<void> {
  const dbUrl = process.env.DATABASE_URL || `file:${config.dbPath}`
  const client = createClient({ url: dbUrl })

  const timestamp = formatDate(new Date())
  const sqlFileName = `reticulum_${timestamp}.sql`
  const sqlPath = join(config.backupDir, sqlFileName)

  console.log('导出数据为 SQL 格式...')
  console.log(`SQL 文件: ${sqlPath}`)

  try {
    // 获取所有表
    const tablesResult = await client.execute({
      sql: "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
    })

    const tables = tablesResult.rows.map(row => String(row.name))
    const sqlLines: string[] = []

    sqlLines.push('-- Reticulum Database Export')
    sqlLines.push(`-- Generated: ${new Date().toISOString()}`)
    sqlLines.push('')
    sqlLines.push('PRAGMA foreign_keys = OFF;')
    sqlLines.push('BEGIN TRANSACTION;')
    sqlLines.push('')

    for (const table of tables) {
      sqlLines.push(`-- Table: ${table}`)

      // 获取表结构
      const schemaResult = await client.execute({
        sql: `SELECT sql FROM sqlite_master WHERE type='table' AND name = ?`,
        args: [table]
      })

      if (schemaResult.rows[0]?.sql) {
        sqlLines.push(`DROP TABLE IF EXISTS ${table};`)
        sqlLines.push(String(schemaResult.rows[0].sql) + ';')
        sqlLines.push('')
      }

      // 获取表数据
      const dataResult = await client.execute({
        sql: `SELECT * FROM ${table}`
      })

      for (const row of dataResult.rows) {
        const columns = Object.keys(row)
        const values = columns.map(col => {
          const val = row[col]
          if (val === null) return 'NULL'
          if (typeof val === 'number') return String(val)
          return `'${String(val).replace(/'/g, "''")}'`
        })

        sqlLines.push(
          `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${values.join(', ')});`
        )
      }

      if (dataResult.rows.length > 0) {
        sqlLines.push('')
      }
    }

    sqlLines.push('COMMIT;')
    sqlLines.push('PRAGMA foreign_keys = ON;')

    // 写入 SQL 文件
    const { writeFileSync } = await import('node:fs')
    writeFileSync(sqlPath, sqlLines.join('\n'), 'utf-8')

    const stats = statSync(sqlPath)
    console.log(`SQL 导出成功! 大小: ${formatFileSize(stats.size)}`)

  } catch (error) {
    console.error('SQL 导出失败:', error)
    throw error
  } finally {
    await client.close()
  }
}

/**
 * 主函数
 */
async function main(): Promise<void> {
  const args = process.argv.slice(2)
  const command = args[0] || 'backup'

  const config = getConfig()

  switch (command) {
    case 'backup':
      await performBackup(config)
      break
    case 'sql':
      if (!existsSync(config.backupDir)) {
        mkdirSync(config.backupDir, { recursive: true })
      }
      await exportToSQL(config)
      break
    case 'help':
    default:
      console.log('用法: tsx scripts/backup.ts [command]')
      console.log('')
      console.log('命令:')
      console.log('  backup    创建数据库文件备份 (默认)')
      console.log('  sql       导出为 SQL 文件')
      console.log('  help      显示帮助信息')
      console.log('')
      console.log('环境变量:')
      console.log('  DATABASE_URL    数据库路径')
      console.log('  BACKUP_DIR      备份目录')
      console.log('  MAX_BACKUPS     保留的最大备份数量 (默认: 7)')
      break
  }
}

// 运行主函数
main().catch(error => {
  console.error('执行失败:', error)
  process.exit(1)
})
