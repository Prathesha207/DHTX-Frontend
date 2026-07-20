'use client';

import React, { useState } from 'react';
import LayoutShell from '@/components/layout/LayoutShell';
import PageHeader from '@/components/layout/PageHeader';
import Icon from '@/components/ui/Icon';
import Dropdown from '@/components/ui/Dropdown';

export default function FormElements() {
  const [selectedStates, setSelectedStates] = useState<string[]>(['CA']);

  const handleStateChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const values = Array.from(e.target.selectedOptions, (option) => option.value);
    setSelectedStates(values);
  };

  return (
    <LayoutShell>
      <PageHeader 
        pretitle="Forms" 
        title="Form elements" 
        className="mb-4"
      />

      <div className="row row-cards">
        <div className="col-12">
          <form className="card" onSubmit={(e) => e.preventDefault()}>
            <div className="card-header">
              <h4 className="card-title font-weight-medium">Form elements</h4>
            </div>
            <div className="card-body">
              <div className="row g-5">
                {/* Column 1 */}
                <div className="col-xl-4">
                  <div className="row">
                    <div className="col-12">
                      <div className="mb-3">
                        <label className="form-label">Static control</label>
                        <div className="form-control-plaintext">Pawel Kuna</div>
                      </div>
                      
                      <div className="mb-3">
                        <label className="form-label">Text</label>
                        <input type="text" className="form-control" name="example-text-input" placeholder="Input placeholder" />
                        <small className="form-hint">Here&apos;s some more info.</small>
                      </div>

                      <div className="mb-3">
                        <label className="form-label">Password</label>
                        <input type="password" className="form-control" name="example-password-input" placeholder="Input placeholder" />
                        <small className="form-hint">Must be 8-20 characters long.</small>
                      </div>

                      <div className="mb-3">
                        <label className="form-label">Disabled</label>
                        <input type="text" className="form-control" name="example-disabled-input" placeholder="Disabled..." value="Well, she turned me into a newt." disabled />
                      </div>

                      <div className="mb-3">
                        <label className="form-label">Readonly</label>
                        <input type="text" className="form-control" name="example-readonly-input" placeholder="Readonly..." value="Well, how'd you become king, then?" readOnly />
                      </div>

                      <div className="mb-3">
                        <label className="form-label required">Required</label>
                        <input type="text" className="form-control" name="example-required-input" placeholder="Required..." required />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Column 2 */}
                <div className="col-xl-4">
                  <div className="row">
                    <div className="col-12">
                      <div className="mb-3">
                        <label className="form-label">Textarea <span className="form-label-description">56/100</span></label>
                        <textarea className="form-control" name="example-textarea" rows={6} placeholder="Content.." defaultValue="Oh! Come and see the violence inherent in the system! Help, help, I'm being repressed! We shall say 'Ni' again to you, if you do not appease us. I'm not a witch. I'm not a witch. Camelot!" />
                      </div>

                      <div className="mb-3">
                        <label className="form-label">Select</label>
                        <select className="form-select" name="example-select">
                          <option value="1">Option 1</option>
                          <option value="2">Option 2</option>
                          <option value="3">Option 3</option>
                        </select>
                      </div>

                      <div className="mb-3">
                        <label className="form-label">Select multiple</label>
                        <select className="form-select" name="example-select-multiple" multiple defaultValue={['1', '3']}>
                          <option value="1">Option 1</option>
                          <option value="2">Option 2</option>
                          <option value="3">Option 3</option>
                        </select>
                      </div>

                      <div className="mb-3">
                        <label className="form-label">Select multiple states</label>
                        <select className="form-select" multiple value={selectedStates} onChange={handleStateChange}>
                          <option value="AL">Alabama</option>
                          <option value="AK">Alaska</option>
                          <option value="AZ">Arizona</option>
                          <option value="CA">California</option>
                          <option value="NY">New York</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Column 3 */}
                <div className="col-xl-4">
                  <div className="row">
                    <div className="col-12">
                      <div className="mb-3">
                        <label className="form-label">Input group</label>
                        <div className="input-group mb-2">
                          <input type="text" className="form-control" placeholder="Search for…" />
                          <button className="btn" type="button">Go!</button>
                        </div>
                        <div className="input-group">
                          <Dropdown
                            toggle={
                              <button className="btn dropdown-toggle" type="button">
                                Action
                              </button>
                            }
                          >
                            <a className="dropdown-item" href="#">Action 1</a>
                            <a className="dropdown-item" href="#">Action 2</a>
                          </Dropdown>
                          <input type="text" className="form-control" aria-label="Text input with dropdown button" />
                        </div>
                      </div>

                      <div className="mb-3">
                        <label className="form-label">Input with icons</label>
                        <div className="input-icon mb-3">
                          <span className="input-icon-addon">
                            <Icon name="user" />
                          </span>
                          <input type="text" className="form-control" placeholder="Username" />
                        </div>
                        <div className="input-icon">
                          <input type="text" className="form-control" placeholder="Search…" />
                          <span className="input-icon-addon">
                            <Icon name="search" />
                          </span>
                        </div>
                      </div>

                      <div className="mb-3">
                        <label className="form-label">Input with help icon</label>
                        <div className="row g-2">
                          <div className="col">
                            <input type="text" className="form-control" placeholder="Search for…" />
                          </div>
                          <div className="col-auto align-self-center">
                            <span className="form-help" title="ZIP Code must be US or CDN format.">?</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="card-footer text-end">
              <div className="d-flex">
                <a href="#" className="btn btn-link">Cancel</a>
                <button type="submit" className="btn btn-primary ms-auto">Send data</button>
              </div>
            </div>
          </form>
        </div>

        {/* Checkboxes and Radios */}
        <div className="col-md-6">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Checkboxes &amp; Radios</h3>
            </div>
            <div className="card-body">
              <div className="mb-3">
                <label className="form-label">Checkboxes</label>
                <div>
                  <label className="form-check">
                    <input className="form-check-input" type="checkbox" defaultChecked />
                    <span className="form-check-label">Check this custom checkbox</span>
                  </label>
                  <label className="form-check">
                    <input className="form-check-input" type="checkbox" />
                    <span className="form-check-label">But not this one</span>
                  </label>
                  <label className="form-check">
                    <input className="form-check-input" type="checkbox" disabled />
                    <span className="form-check-label">Disabled checkbox</span>
                  </label>
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label">Radios</label>
                <div>
                  <label className="form-check">
                    <input className="form-check-input" type="radio" name="radios-demo" defaultChecked />
                    <span className="form-check-label">Toggle this custom radio</span>
                  </label>
                  <label className="form-check">
                    <input className="form-check-input" type="radio" name="radios-demo" />
                    <span className="form-check-label">Or toggle this other custom radio</span>
                  </label>
                  <label className="form-check">
                    <input className="form-check-input" type="radio" disabled />
                    <span className="form-check-label">Disabled radio</span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Switches and Select Groups */}
        <div className="col-md-6">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Switches and Sizes</h3>
            </div>
            <div className="card-body">
              <div className="mb-3">
                <label className="form-label">Toggle switches</label>
                <div>
                  <label className="form-check form-switch">
                    <input className="form-check-input" type="checkbox" defaultChecked />
                    <span className="form-check-label">Toggle switch default checked</span>
                  </label>
                  <label className="form-check form-switch">
                    <input className="form-check-input" type="checkbox" />
                    <span className="form-check-label">Toggle switch default unchecked</span>
                  </label>
                  <label className="form-check form-switch">
                    <input className="form-check-input" type="checkbox" disabled />
                    <span className="form-check-label">Toggle switch disabled</span>
                  </label>
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label">Form control sizes</label>
                <input className="form-control form-control-lg mb-3" type="text" placeholder="Large input (.form-control-lg)" />
                <input className="form-control mb-3" type="text" placeholder="Default input" />
                <input className="form-control form-control-sm" type="text" placeholder="Small input (.form-control-sm)" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </LayoutShell>
  );
}
