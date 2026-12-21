export type GleamTourTrackId = 'functions-and-control' | 'lists-and-data'

export interface GleamTourLesson {
  anchor: string
  title: string
  titleEn: string
  url: string
}

export interface GleamTourGroup {
  title: string
  titleEn: string
  lessons: GleamTourLesson[]
}

export interface GleamTourTrack {
  id: GleamTourTrackId
  groups: GleamTourGroup[]
}

export const GLEAM_TOUR_TRACKS: Record<GleamTourTrackId, GleamTourTrack> = {
  'functions-and-control': {
    id: 'functions-and-control',
    groups: [
      {
        title: '基础',
        titleEn: 'Basics',
        lessons: [
          {
            anchor: 'hello-world',
            title: 'Hello world',
            titleEn: 'Hello world',
            url: 'https://tour.gleam.run/basics/hello-world/',
          },
          {
            anchor: 'modules',
            title: '模块',
            titleEn: 'Modules',
            url: 'https://tour.gleam.run/basics/modules/',
          },
          {
            anchor: 'unqualified-imports',
            title: '非限定导入',
            titleEn: 'Unqualified imports',
            url: 'https://tour.gleam.run/basics/unqualified-imports/',
          },
          {
            anchor: 'type-checking',
            title: '类型检查',
            titleEn: 'Type checking',
            url: 'https://tour.gleam.run/basics/type-checking/',
          },
          {
            anchor: 'ints',
            title: '整数',
            titleEn: 'Ints',
            url: 'https://tour.gleam.run/basics/ints/',
          },
          {
            anchor: 'equality',
            title: '相等性',
            titleEn: 'Equality',
            url: 'https://tour.gleam.run/basics/equality/',
          },
          {
            anchor: 'strings',
            title: '字符串',
            titleEn: 'Strings',
            url: 'https://tour.gleam.run/basics/strings/',
          },
          {
            anchor: 'bools',
            title: '布尔值',
            titleEn: 'Bools',
            url: 'https://tour.gleam.run/basics/bools/',
          },
          {
            anchor: 'assignments',
            title: '绑定赋值',
            titleEn: 'Assignments',
            url: 'https://tour.gleam.run/basics/assignments/',
          },
          {
            anchor: 'discard-patterns',
            title: '丢弃模式',
            titleEn: 'Discard patterns',
            url: 'https://tour.gleam.run/basics/discard-patterns/',
          },
          {
            anchor: 'type-annotations',
            title: '类型注解',
            titleEn: 'Type annotations',
            url: 'https://tour.gleam.run/basics/type-annotations/',
          },
          {
            anchor: 'type-imports',
            title: '类型导入',
            titleEn: 'Type imports',
            url: 'https://tour.gleam.run/basics/type-imports/',
          },
          {
            anchor: 'type-aliases',
            title: '类型别名',
            titleEn: 'Type aliases',
            url: 'https://tour.gleam.run/basics/type-aliases/',
          },
          {
            anchor: 'blocks',
            title: '代码块',
            titleEn: 'Blocks',
            url: 'https://tour.gleam.run/basics/blocks/',
          },
        ],
      },
      {
        title: '函数',
        titleEn: 'Functions',
        lessons: [
          {
            anchor: 'functions',
            title: '函数',
            titleEn: 'Functions',
            url: 'https://tour.gleam.run/functions/functions/',
          },
          {
            anchor: 'higher-order-functions',
            title: '高阶函数',
            titleEn: 'Higher order functions',
            url: 'https://tour.gleam.run/functions/higher-order-functions/',
          },
          {
            anchor: 'anonymous-functions',
            title: '匿名函数',
            titleEn: 'Anonymous functions',
            url: 'https://tour.gleam.run/functions/anonymous-functions/',
          },
          {
            anchor: 'generic-functions',
            title: '泛型函数',
            titleEn: 'Generic functions',
            url: 'https://tour.gleam.run/functions/generic-functions/',
          },
        ],
      },
      {
        title: '控制流',
        titleEn: 'Control',
        lessons: [
          {
            anchor: 'case-expressions',
            title: 'Case 表达式',
            titleEn: 'Case expressions',
            url: 'https://tour.gleam.run/flow-control/case-expressions/',
          },
          {
            anchor: 'variable-patterns',
            title: '变量模式',
            titleEn: 'Variable patterns',
            url: 'https://tour.gleam.run/flow-control/variable-patterns/',
          },
          {
            anchor: 'string-patterns',
            title: '字符串模式',
            titleEn: 'String patterns',
            url: 'https://tour.gleam.run/flow-control/string-patterns/',
          },
          {
            anchor: 'recursion',
            title: '递归',
            titleEn: 'Recursion',
            url: 'https://tour.gleam.run/flow-control/recursion/',
          },
          {
            anchor: 'tail-calls',
            title: '尾调用',
            titleEn: 'Tail calls',
            url: 'https://tour.gleam.run/flow-control/tail-calls/',
          },
          {
            anchor: 'multiple-subjects',
            title: '多主体匹配',
            titleEn: 'Multiple subjects',
            url: 'https://tour.gleam.run/flow-control/multiple-subjects/',
          },
          {
            anchor: 'alternative-patterns',
            title: '备选模式',
            titleEn: 'Alternative patterns',
            url: 'https://tour.gleam.run/flow-control/alternative-patterns/',
          },
        ],
      },
    ],
  },
  'lists-and-data': {
    id: 'lists-and-data',
    groups: [
      {
        title: '列表',
        titleEn: 'Lists',
        lessons: [
          {
            anchor: 'lists',
            title: '列表',
            titleEn: 'Lists',
            url: 'https://tour.gleam.run/basics/lists/',
          },
          {
            anchor: 'constants',
            title: '常量',
            titleEn: 'Constants',
            url: 'https://tour.gleam.run/basics/constants/',
          },
          {
            anchor: 'list-patterns',
            title: '列表模式',
            titleEn: 'List patterns',
            url: 'https://tour.gleam.run/flow-control/list-patterns/',
          },
          {
            anchor: 'list-recursion',
            title: '列表递归',
            titleEn: 'List recursion',
            url: 'https://tour.gleam.run/flow-control/list-recursion/',
          },
          {
            anchor: 'pattern-aliases',
            title: '模式别名',
            titleEn: 'Pattern aliases',
            url: 'https://tour.gleam.run/flow-control/pattern-aliases/',
          },
          {
            anchor: 'guards',
            title: '守卫条件',
            titleEn: 'Guards',
            url: 'https://tour.gleam.run/flow-control/guards/',
          },
        ],
      },
      {
        title: '数据类型',
        titleEn: 'Data types',
        lessons: [
          {
            anchor: 'tuples',
            title: '元组',
            titleEn: 'Tuples',
            url: 'https://tour.gleam.run/data-types/tuples/',
          },
          {
            anchor: 'custom-types',
            title: '自定义类型',
            titleEn: 'Custom types',
            url: 'https://tour.gleam.run/data-types/custom-types/',
          },
          {
            anchor: 'records',
            title: '记录',
            titleEn: 'Records',
            url: 'https://tour.gleam.run/data-types/records/',
          },
          {
            anchor: 'record-accessors',
            title: '记录访问器',
            titleEn: 'Record accessors',
            url: 'https://tour.gleam.run/data-types/record-accessors/',
          },
          {
            anchor: 'record-pattern-matching',
            title: '记录模式匹配',
            titleEn: 'Record pattern matching',
            url: 'https://tour.gleam.run/data-types/record-pattern-matching/',
          },
          {
            anchor: 'record-updates',
            title: '记录更新',
            titleEn: 'Record updates',
            url: 'https://tour.gleam.run/data-types/record-updates/',
          },
          {
            anchor: 'generic-custom-types',
            title: '泛型自定义类型',
            titleEn: 'Generic custom types',
            url: 'https://tour.gleam.run/data-types/generic-custom-types/',
          },
          {
            anchor: 'nil',
            title: 'Nil',
            titleEn: 'Nil',
            url: 'https://tour.gleam.run/data-types/nil/',
          },
          {
            anchor: 'results',
            title: 'Result 类型',
            titleEn: 'Results',
            url: 'https://tour.gleam.run/data-types/results/',
          },
        ],
      },
      {
        title: '函数进阶',
        titleEn: 'More about functions',
        lessons: [
          {
            anchor: 'pipelines',
            title: '管道运算符',
            titleEn: 'Pipelines',
            url: 'https://tour.gleam.run/functions/pipelines/',
          },
          {
            anchor: 'labelled-arguments',
            title: '具名参数',
            titleEn: 'Labelled arguments',
            url: 'https://tour.gleam.run/functions/labelled-arguments/',
          },
          {
            anchor: 'label-shorthand-syntax',
            title: '标签简写语法',
            titleEn: 'Label shorthand syntax',
            url: 'https://tour.gleam.run/functions/label-shorthand-syntax/',
          },
        ],
      },
      {
        title: '标准库',
        titleEn: 'Standard library',
        lessons: [
          {
            anchor: 'standard-library-package',
            title: '标准库包',
            titleEn: 'Standard library package',
            url: 'https://tour.gleam.run/standard-library/standard-library-package/',
          },
          {
            anchor: 'list-module',
            title: 'List 模块',
            titleEn: 'List module',
            url: 'https://tour.gleam.run/standard-library/list-module/',
          },
          {
            anchor: 'dict-module',
            title: 'Dict 模块',
            titleEn: 'Dict module',
            url: 'https://tour.gleam.run/standard-library/dict-module/',
          },
          {
            anchor: 'option-module',
            title: 'Option 模块',
            titleEn: 'Option module',
            url: 'https://tour.gleam.run/standard-library/option-module/',
          },
          {
            anchor: 'result-module',
            title: 'Result 模块',
            titleEn: 'Result module',
            url: 'https://tour.gleam.run/standard-library/result-module/',
          },
        ],
      },
      {
        title: '进阶特性',
        titleEn: 'Advanced features',
        lessons: [
          {
            anchor: 'use',
            title: 'Use 表达式',
            titleEn: 'Use',
            url: 'https://tour.gleam.run/advanced-features/use/',
          },
          {
            anchor: 'todo',
            title: 'Todo',
            titleEn: 'Todo',
            url: 'https://tour.gleam.run/advanced-features/todo/',
          },
          {
            anchor: 'externals',
            title: '外部函数',
            titleEn: 'Externals',
            url: 'https://tour.gleam.run/advanced-features/externals/',
          },
        ],
      },
    ],
  },
}

export function flattenGleamTrack(trackId: GleamTourTrackId): (GleamTourLesson & {
  groupTitle: string
  index: number
})[] {
  const track = GLEAM_TOUR_TRACKS[trackId]
  const out: (GleamTourLesson & { groupTitle: string; index: number })[] = []
  let idx = 0
  for (const group of track.groups) {
    for (const lesson of group.lessons) {
      out.push({ ...lesson, groupTitle: group.title, index: idx })
      idx += 1
    }
  }
  return out
}
