import { afterEach, describe, expect, it } from 'vitest'
import { render, cleanup } from '@testing-library/react'
import { FieldRow } from './field-row.js'
import { Field, Select } from './field.js'
import { Card, CardHead } from './record.js'
import { Empty, Icon } from './surface.js'

afterEach(cleanup)

describe('FieldRow — chữ là của app, dây nối là của kit', () => {
  it('nhãn trỏ đúng vào ô, ô nhắc tới gợi ý', () => {
    const c = render(<FieldRow label="Khách hàng" hint="Tên trên hợp đồng"><Field name="who" /></FieldRow>).container
    const input = c.querySelector('input')!, label = c.querySelector('label')!
    expect(c.firstElementChild!.className).toBe('fos-field-row')
    expect(label.className).toBe('fos-label')
    expect(label.htmlFor).toBe(input.id)
    expect(input.id).not.toBe('')
    const hint = c.querySelector('.fos-hint')!
    expect(input.getAttribute('aria-describedby')).toBe(hint.id)
    expect(input.hasAttribute('aria-invalid')).toBe(false)
    expect(c.querySelector('.fos-error')).toBeNull()
  })

  it('có lỗi thì ô sai, và lỗi được đọc cùng ô', () => {
    const c = render(<FieldRow label="Giá trị" hint="VND" error="Phải lớn hơn 0"><Field name="amt" /></FieldRow>).container
    const input = c.querySelector('input')!
    const ids = input.getAttribute('aria-describedby')!.split(' ')
    expect(ids).toEqual([c.querySelector('.fos-hint')!.id, c.querySelector('.fos-error')!.id])
    expect(input.getAttribute('aria-invalid')).toBe('true')
  })

  it('giữ id và aria-describedby sẵn có của ô', () => {
    const c = render(<FieldRow label="Loại" error="Chọn một"><Select id="k" aria-describedby="x"><option>a</option></Select></FieldRow>).container
    const s = c.querySelector('select')!
    expect(s.id).toBe('k')
    expect(c.querySelector('label')!.htmlFor).toBe('k')
    expect(s.getAttribute('aria-describedby')).toBe(`x ${c.querySelector('.fos-error')!.id}`)
  })

  it('lỗi rỗng không phải lỗi', () => {
    const c = render(<FieldRow label="a" error=""><Field /></FieldRow>).container
    expect(c.querySelector('input')!.hasAttribute('aria-invalid')).toBe(false)
  })

  it('hai hàng trên một màn không trùng id', () => {
    const c = render(<><FieldRow label="a"><Field /></FieldRow><FieldRow label="b"><Field /></FieldRow></>).container
    const [x, y] = [...c.querySelectorAll('input')]
    expect(x.id).not.toBe(y.id)
  })
})

describe('title không phải tiêu đề — kiểu chặn từ lúc viết', () => {
  it('CardHead và Empty không nhận title', () => {
    // @ts-expect-error — title là tooltip của trình duyệt, không phải chữ hiện ra
    void <CardHead title="x" />
    // @ts-expect-error
    void <Card title="x" />
    // @ts-expect-error
    void <Empty title="x" />
    expect(true).toBe(true)
  })
})

describe('Icon — lưới nét 24 đơn vị là mặc định', () => {
  it('đường vẽ chép từ bộ icon nét hiện đúng', () => {
    const svg = render(<Icon decorative><path d="M4 6h16" /></Icon>).container.querySelector('svg')!
    expect(svg.getAttribute('viewBox')).toBe('0 0 24 24')
    expect(svg.getAttribute('fill')).toBe('none')
    expect(svg.getAttribute('stroke')).toBe('currentColor')
  })
  it('icon đặc vẫn đè được', () => {
    const svg = render(<Icon decorative viewBox="0 0 16 16" fill="currentColor" stroke="none"><path d="M0 0h16v16z" /></Icon>).container.querySelector('svg')!
    expect([svg.getAttribute('viewBox'), svg.getAttribute('fill'), svg.getAttribute('stroke')]).toEqual(['0 0 16 16', 'currentColor', 'none'])
  })
})
