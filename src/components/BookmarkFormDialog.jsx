import { AutoComplete, Form } from 'antd'
import IconFormDialog from './IconFormDialog'

/** 网页收藏弹窗：在共享图标表单上追加分类选择，按需加载以拆出 Form / AutoComplete */
export default function BookmarkFormDialog({ categories, ...props }) {
  return (
    <IconFormDialog
      {...props}
      extraFields={
        <Form.Item name="category" label="分类">
          <AutoComplete
            options={categories.filter((item) => item !== '全部').map((item) => ({ value: item }))}
            placeholder="选择已有分类或直接输入新分类"
          />
        </Form.Item>
      }
    />
  )
}
