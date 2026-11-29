import React, { forwardRef, useState, useRef, useEffect, useId, useMemo } from 'react'
import { ChevronDown, AlertCircle, Check } from 'lucide-react'

export interface SelectOption {
  value: string | number
  label: string
  disabled?: boolean
}

export interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  label?: string
  error?: string
  helperText?: string
  icon?: React.ComponentType<{ className?: string }>
  options?: SelectOption[]
  variant?: 'emerald' | 'amber' | 'blue'
  inputSize?: 'sm' | 'md' | 'lg'
  placeholder?: string
  containerClassName?: string
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      label,
      error,
      helperText,
      icon: Icon,
      options,
      children,
      variant = 'emerald',
      inputSize = 'md',
      placeholder = 'Select option...',
      className = '',
      containerClassName = '',
      disabled = false,
      required,
      id: customId,
      value,
      defaultValue,
      onChange,
      name,
      ...props
    },
    ref
  ) => {
    const generatedId = useId()
    const selectId = customId || generatedId
    const containerRef = useRef<HTMLDivElement>(null)
    const hiddenSelectRef = useRef<HTMLSelectElement>(null)

    const [isOpen, setIsOpen] = useState(false)
    const [internalValue, setInternalValue] = useState<string | number | readonly string[]>(
      value !== undefined ? value : defaultValue !== undefined ? defaultValue : ''
    )

    // Sync external value when controlled
    useEffect(() => {
      if (value !== undefined) {
        setInternalValue(value)
      }
    }, [value])

    // Parse options from prop or children
    const parsedOptions: SelectOption[] = useMemo(() => {
      if (options && options.length > 0) return options
      if (!children) return []
      const opts: SelectOption[] = []
      React.Children.forEach(children, (child) => {
        if (React.isValidElement(child) && child.type === 'option') {
          const childProps = child.props as any
          opts.push({
            value: childProps.value ?? '',
            label: String(childProps.children ?? childProps.value ?? ''),
            disabled: childProps.disabled,
          })
        }
      })
      return opts
    }, [options, children])

    // Find current label
    const selectedOption = parsedOptions.find((opt) => {
      if (Array.isArray(internalValue)) {
        return internalValue.includes(String(opt.value))
      }
      return String(opt.value) === String(internalValue)
    })

    // Handle outside click to close
    useEffect(() => {
      const handleClickOutside = (e: MouseEvent | TouchEvent) => {
        if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
          setIsOpen(false)
        }
      }
      if (isOpen) {
        document.addEventListener('mousedown', handleClickOutside)
        document.addEventListener('touchstart', handleClickOutside)
      }
      return () => {
        document.removeEventListener('mousedown', handleClickOutside)
        document.removeEventListener('touchstart', handleClickOutside)
      }
    }, [isOpen])

    // Handle keydown (Escape to close, Enter to open)
    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false)
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (!isOpen) {
          e.preventDefault()
          setIsOpen(true)
        }
      }
    }

    const handleSelectOption = (opt: SelectOption) => {
      if (opt.disabled) return
      setInternalValue(opt.value)
      setIsOpen(false)

      if (onChange) {
        // Construct synthetic change event
        const syntheticEvent = {
          target: { value: opt.value, name: name || '' },
          currentTarget: { value: opt.value, name: name || '' },
          type: 'change',
          bubbles: true,
          cancelable: true,
        } as unknown as React.ChangeEvent<HTMLSelectElement>

        onChange(syntheticEvent)
      }
    }

    // Size variations matching modern ERP inputs
    const sizeClasses = {
      sm: 'px-3 py-1.5 text-xs',
      md: 'px-4 py-2.5 text-sm',
      lg: 'px-4 py-3 text-base',
    }

    const paddingLeftClass = Icon ? 'pl-10' : ''
    const paddingRightClass = 'pr-10'

    // Focus ring variants - 4px soft ring matching modern ERP design
    const activeFocusClass = isOpen
      ? variant === 'blue'
        ? 'border-blue-500 ring-4 ring-blue-500/10'
        : variant === 'amber'
        ? 'border-amber-500 ring-4 ring-amber-500/10'
        : 'border-emerald-500 ring-4 ring-emerald-500/10'
      : ''

    const borderClass = error
      ? 'border-rose-300 text-rose-900 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10'
      : isOpen
      ? activeFocusClass
      : 'border-gray-200 text-gray-700 hover:border-gray-300'

    return (
      <div
        ref={containerRef}
        className={`w-full flex flex-col gap-1.5 ${containerClassName}`}
        onKeyDown={handleKeyDown}
      >
        {/* Label */}
        {label && (
          <label
            htmlFor={selectId}
            className="block text-xs font-semibold text-slate-700 select-none"
          >
            {label}
            {required && <span className="text-rose-500 ml-1">*</span>}
          </label>
        )}

        {/* Hidden native select for form submit and ref compatibility */}
        <select
          ref={(node) => {
            hiddenSelectRef.current = node
            if (typeof ref === 'function') {
              ref(node)
            } else if (ref) {
              ;(ref as any).current = node
            }
          }}
          id={selectId}
          name={name}
          value={internalValue}
          required={required}
          disabled={disabled}
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
          onChange={() => {}}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {parsedOptions.map((opt) => (
            <option key={String(opt.value)} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        {/* Custom Trigger Button */}
        <div className="relative w-full">
          {Icon && (
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400 z-10">
              <Icon className="w-4 h-4" />
            </div>
          )}

          <button
            type="button"
            disabled={disabled}
            onClick={() => setIsOpen((prev) => !prev)}
            className={`
              w-full flex items-center justify-between text-left
              appearance-none rounded-xl border bg-white
              font-medium outline-none transition-all cursor-pointer select-none
              ${sizeClasses[inputSize]}
              ${paddingLeftClass}
              ${paddingRightClass}
              ${borderClass}
              disabled:bg-gray-50 disabled:text-gray-400 disabled:border-gray-200 disabled:cursor-not-allowed
              ${className}
            `}
          >
            <span
              className={`block truncate ${
                !selectedOption && placeholder ? 'text-gray-400 font-normal' : 'text-gray-800'
              }`}
            >
              {selectedOption ? selectedOption.label : placeholder}
            </span>
          </button>

          {/* Centered ChevronDown with smooth rotation animation */}
          <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
            <ChevronDown
              size={16}
              className={`transition-transform duration-200 ${
                isOpen ? 'rotate-180 text-emerald-600' : 'text-gray-400'
              }`}
            />
          </div>

          {/* Custom Floating Dropdown Menu (no native OS white box) */}
          {isOpen && (
            <div className="absolute z-50 left-0 right-0 mt-1.5 bg-white rounded-xl border border-gray-100 shadow-xl shadow-slate-900/10 py-1.5 max-h-60 overflow-y-auto outline-none transition-all">
              {parsedOptions.length === 0 ? (
                <div className="px-4 py-3 text-xs text-slate-400 text-center">
                  No options available
                </div>
              ) : (
                parsedOptions.map((opt) => {
                  const isSelected = Array.isArray(internalValue)
                    ? internalValue.includes(String(opt.value))
                    : String(opt.value) === String(internalValue)
                  return (
                    <div
                      key={String(opt.value)}
                      onClick={() => handleSelectOption(opt)}
                      className={`
                        px-3.5 py-2 mx-1 rounded-lg text-sm font-medium flex items-center justify-between cursor-pointer transition-colors
                        ${
                          opt.disabled
                            ? 'opacity-40 cursor-not-allowed text-gray-400'
                            : isSelected
                            ? 'bg-emerald-50 text-emerald-800 font-semibold'
                            : 'text-gray-700 hover:bg-slate-50 hover:text-slate-900'
                        }
                      `}
                    >
                      <span className="truncate">{opt.label}</span>
                      {isSelected && (
                        <Check className="w-4 h-4 text-emerald-600 flex-shrink-0 ml-2" />
                      )}
                    </div>
                  )
                })
              )}
            </div>
          )}
        </div>

        {/* Error or Helper Text */}
        {error ? (
          <p className="flex items-center gap-1 text-xs text-rose-600 font-medium mt-0.5">
            <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
            <span>{error}</span>
          </p>
        ) : helperText ? (
          <p className="text-xs text-slate-500 mt-0.5">{helperText}</p>
        ) : null}
      </div>
    )
  }
)

Select.displayName = 'Select'

