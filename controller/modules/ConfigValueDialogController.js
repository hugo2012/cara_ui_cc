sap.ui.define([
	"sap/base/util/UriParameters",
	"sap/base/util/deepClone",
	"sap/ui/Device",
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/m/Popover",
	"sap/m/Button",
	"sap/m/library",
	"sap/ui/core/dnd/DragInfo",
	"sap/f/dnd/GridDropInfo",
	"sap/ui/core/library",
	"sap/m/MessageToast",
	"sap/m/MessageBox",
	"sap/ui/core/Fragment",
	"../modules/Base",
	"sap/ui/model/Filter"
], function (UriParameters, deepClone, Device, Controller, JSONModel, Popover, Button, library, DragInfo, GridDropInfo, coreLibrary,
	MessageToast, MessageBox,
	Fragment, Base, Filter) {
	"use strict";

    let oDataContext = null;

	return { 
        openDialog(oSelectedItemContext){
            oDataContext = oSelectedItemContext;
            let sActivity = oDataContext.Activity;
            let sProresp = oDataContext.Proresp;
            let that = this;
            let {
                Cocode,
                Legal,
                Plant,
                Projid
            } = that.getModel("selectionModel").getProperty("/urlParam");
            that.getView().setModel(new JSONModel({
                S4ConfigData: []
            }), "valueCaptureSearchModel");
            that.setBusy(true);
            that.getService().getViewFieldSet(sActivity).then((aData) => {
                // Singleton of all view name
                let aViewName = [...new Set(aData.map(item => item.Viewname))];
                // Contain all config of all columns of all view name
                let mColumnConfig = {}; // viewname -> [columng config]
                let aColumnConfig = []; // [column config]}
                let aViewColumnConfig = []; // [{viewname, [column config]}];
                // Decode, encoder viewname, viewname may contain special char like / -> need to encode
                let mViewNameDecoder = {};
                let mViewNameEncoder = {};
                let mViewNameDescription = {};
                let aEncodedViewName = [];
                aViewName.forEach((sViewName, iIndex) => {
                    let sNewViewName = "view" + iIndex;

                    aEncodedViewName.push(sNewViewName);
                    mViewNameDecoder[sNewViewName] = sViewName;
                    mViewNameEncoder[sViewName] = sNewViewName;
                })

                
                for (var i = 0; i < aData.length; i++) {
                    let ele = aData[i];
                    let oObj = {
                        id: ele.FIELD_NM,
                        viewNm: mViewNameEncoder[ele.Viewname],
                        pos: parseInt(ele.position),
                        name: ele.SCRTEXT_L,
                        arr: [],
                        checktable: ele.checktable,
                        domname: ele.domname,
                        key: ele.key
                    }

                    mViewNameDescription[oObj.viewNm] = ele.viewtext;
                    if (!(oObj.id === "MANDT")) {
                        if (!mColumnConfig[oObj.viewNm]){
                            mColumnConfig[oObj.viewNm] = [];
                        }
                        mColumnConfig[oObj.viewNm].push(oObj);
                        aColumnConfig.push(oObj);
                    }
                }
                // Convert mColumnConfig to List type
                aViewColumnConfig = Object.entries(mColumnConfig).map(([sViewName, aColumnConfig]) => {
                    return {
                        encodedViewName: sViewName,
                        viewName: mViewNameDecoder[sViewName],
                        viewNameDes: mViewNameDescription[sViewName],
                        columnConfig: aColumnConfig
                    }
                });

            
                // Encode view name, viewname may contain /
                that.getModel("valueCaptureSearchModel").setProperty("/s4ViewNameEncoder", mViewNameEncoder);
                that.getModel("valueCaptureSearchModel").setProperty("/s4ViewNameDecoder", mViewNameDecoder);
                that.getModel("valueCaptureSearchModel").setProperty("/viewNameList", aEncodedViewName);
                that.getModel("valueCaptureSearchModel").setProperty("/viewNameColumnConfigList", aViewColumnConfig);
                that.getModel("valueCaptureSearchModel").setProperty("/columnConfigList", aColumnConfig);
                return aViewName;
            }).then((aViewName) => {
                let aPromiseGetData = aViewName.reduce((aSum, sView) => {
                    aSum.push(that.getService().getConfigurationData(Projid, Plant, Cocode, sActivity, sView, sProresp));
                    return aSum;
                }, []);

                return Promise.allSettled(aPromiseGetData);
            }).then((aResult) => {
                let aSumData = aResult.reduce(function (aSumArr, oResult) {
                    return aSumArr.concat(oResult.value);
                }, []);

                let aColRes = that.getModel("valueCaptureSearchModel").getProperty("/columnConfigList");
                let aS4FieldData = that.configValueDialog._mapConfigurationDataToTableData.call(that, aSumData || [], aColRes);
                that.getView().getModel("valueCaptureSearchModel").setProperty("/S4ConfigData", aS4FieldData);
            }).finally(() => {
                that.setBusy(false);
            })

            if (!that.byId("configValueDialog")) {
                // set the view to busy state
                that.getView().setBusy(true);
                // load asynchronous XML fragment
                Fragment.load({
                    id:  that.getView().getId(),
                    name: "com.bosch.rbf0.cara.configcatalogue.view.fragment.ConfigValueDialog",
                    controller: that
                }).then(function (oDialog) {
                    // remove the busy state
                    that.getView().setBusy(false);
                    // connect dialog to the root view of this component (models, lifecycle)
                    that.getView().addDependent(oDialog);
                    oDialog.open();
                    // Start of POC Code added by Nivedita
                    //that.getView().byId("ExcelPOCSideNav").setVisible(false);
                    // End of POC Code added by Nivedita
                }.bind(this));
            } else {
                this.byId("configValueDialog").open();
            }
        },

        getDialogR3ConfigValueTable: function () {
            return this.byId("updateR3Table");
        },

        configValueDialogContentRenderer: function (sId, oContext) {
            let oIconTabBarFilter = new sap.m.IconTabFilter({
                text: "{valueCaptureSearchModel>viewNameDes}",
                key: "{valueCaptureSearchModel>encodedViewName}"
            });
            let sViewName = oContext.getProperty("encodedViewName");
            let aColumnConfig = oContext.getProperty("columnConfig");
            this.configValueDialog._renderViewConfigTable.call(this, oIconTabBarFilter, aColumnConfig, sViewName);
            return oIconTabBarFilter;
        },
        _renderViewConfigTable: function (oIconTabBarFilter, aColumnConfig, sViewName){
            // Render table
            let oTable = new sap.m.Table({
                noDataText: "No values for this view in the S/4 System yet!",
                sticky: [sap.m.Sticky.ColumnHeaders]
            });
            this.configValueDialog._addNewColumn2Table(oTable, aColumnConfig);
            // Build row template for a table
            let aCell = [];
            aCell.push(new sap.m.Button({
                icon: "sap-icon://delete",
                press: this.configValueDialog.onDeleteS4ConfigDataRow.bind(this)
            }));

            for (var i = 0; i < aColumnConfig.length; i++) {
                if (aColumnConfig[i].viewNm !== sViewName){
                    continue;
                }

                aCell.push(new sap.m.Input({
                        showValueHelp: aColumnConfig[i].checktable !== "",
                        valueHelpRequest: this.configValueDialog.onInputShowValueHelp.bind(this, aColumnConfig[i]),
                        value: `{valueCaptureSearchModel>${aColumnConfig[i].id}/value}`,
                        valueState: `{valueCaptureSearchModel>${aColumnConfig[i].id}/valueState}`,
                        valueStateMessage: `{valueCaptureSearchModel>${aColumnConfig[i].id}/valueStateMessage}`
                    }));
            }
            oTable.bindAggregation("items", {
                path: `valueCaptureSearchModel>/S4ConfigData/${sViewName}`,
                template: new sap.m.ColumnListItem({
                    cells: aCell
                })
            });
            oIconTabBarFilter.destroyContent();
            oIconTabBarFilter.addContent(new sap.m.ScrollContainer({
                vertical: true,
                content: oTable,
                width: "100%",
                height: "100%"
            }));
        },
        /**
         * Add new column to the Table
         * * @param aColumnConfig - Column Details Array
         * @private
         */
        _addNewColumn2Table: function (oTable, aColumnConfig) {
            //sort based on position
            aColumnConfig.sort((a, b) => {
                return a.pos - b.pos;
            });
            oTable.addColumn(new sap.m.Column({
                width: "3rem"
            }));
            for (var i = 0; i < aColumnConfig.length; i++) {
                let oColumn = new sap.m.Column({
                    width: "11.5em",
                    header: new sap.m.Label({
                        text: aColumnConfig[i].name,
                        wrapping: true,
                        required: aColumnConfig[i].key === "X"
                    })
                });
                oTable.addColumn(oColumn);
            }
        },
        onInputShowValueHelp: function (oColumnConfig, oEvent){
            let that = this;
            let mViewNameDecoder = that.getModel("valueCaptureSearchModel").getProperty("/s4ViewNameDecoder");
            let sActivity = oDataContext.Activity;
            let sProresp = oDataContext.Proresp;
            let {
                Cocode,
                Legal,
                Plant,
                Projid
            } = that.getModel("selectionModel").getProperty("/urlParam");
            let sPath = oEvent.getSource().getBinding("value").getPath();
            let sView = mViewNameDecoder[oColumnConfig.viewNm];
            let sField = oColumnConfig.id;
            that.getModel("selectionModel").setProperty("/currentConfigValueInputAbsPath", oEvent.getSource().getBinding("value").getResolvedPath());
            that.getService().getFieldValue(Projid, Plant, Cocode, sActivity, sView, sProresp, sField, oColumnConfig.checktable, oColumnConfig.domname).then((aData)=> {
                that.getModel("valueCaptureSearchModel").setProperty("/fieldValueList", aData.map((oData) => oData.Value))
            });
            
            if (!that._pFieldValueDialog) {
                that._pFieldValueDialog = Fragment.load({
                    id: that.getView().getId(),
                    name: "com.bosch.rbf0.cara.configcatalogue.view.fragment.FieldValueSelectionDialog",
                    controller: that
                }).then(function (oDialog){
                    that.getView().addDependent(oDialog);
                    return oDialog;
                });
            }

            that._pFieldValueDialog.then(function(oDialog){
                oDialog.open();
            }.bind(that));
        },
        onFieldValueSelectionDialogConfirm: function (oEvent){
            let that = this;
            let sPath = that.getModel("selectionModel").getProperty("/currentConfigValueInputAbsPath");
            let sValue = oEvent.getParameter("selectedItem").getBindingContext("valueCaptureSearchModel").getObject();
            that.getModel("valueCaptureSearchModel").setProperty(sPath, sValue);
        },
        // Start of POC Code added by Nivedita
        /*onExcelUpdate: function(){
            var oExcelPOCSideNav = this.byId("ExcelPOCSideNav"), 
                bExpanded = oExcelPOCSideNav.getExpanded();
            oExcelPOCSideNav.setExpanded(!bExpanded);
            //this.getView().byId("ExcelPOCSideNav").setVisible(true);
            //var oSideNav = this.getView().byId("ExcelPOCSideNav");
            //oSideNav.attachSelect(function(oEvent){
                //console.log(oEvent.getSource());
            //});
        }, 
        handleSideNavSelect: function(oEvent){
            console.log(oEvent.getSource());
        }, 
        handleSideNavListSelect: function(oEvent){
            console.log(oEvent.getSource());
        }, 
        handleSideNavItemSelect: function(oEvent){
            console.log(oEvent.getSource());
        }, */
        // End of POC Code added by Nivedita
        onR3Update: function (oEvent) {
            let oPromiseGetR3Plant = new Promise((resolve, reject) => {
                let oView = this.getView();
                if (!this._r3SelectionDialog) {
                    this._r3SelectionDialog = Fragment.load({
                        id: oView.getId(),
                        name: "com.bosch.rbf0.cara.configcatalogue.view.fragment.R3SelectionDialog",
                        controller: this
                    })
                }

                this._r3SelectionDialog.then(function (oDialog) {
                    oView.addDependent(oDialog);
                    this.configValueDialog.getRelatedR3Plant.call(this);

                    oDialog.open();
                    oDialog.attachConfirm(function (oEvent) {
                        let aSelectedR3PlantData = oEvent.getParameter("selectedContexts").map((oContext) => oContext.getObject());
                        resolve(aSelectedR3PlantData);
                    })
                    oDialog.attachCancel(function (oEvent) {
                        reject();
                    })
                }.bind(this));
            });

            oPromiseGetR3Plant.then(function (aSelectedR3PlantData) {
                this.configValueDialog.openGetR3DataDialog.call(this, aSelectedR3PlantData);
            }.bind(this));
        },
        getRelatedR3Plant: function () {
            let that = this;
            that.getView().getModel("dataModel").setProperty("/availableR3Plant", []);
            let {
                Cocode: sCocode,
                Legal: sLegal,
                Plant: sS4Plant,
                Projid: sProjid
            } = that.getModel("selectionModel").getProperty("/urlParam");
            that.getService().getAllRolloutProject().then((aData) => {
                let aRolloutProj = aData.filter(({
                    Projid,
                    Cocode,
                    Legal,
                    Plant
                }) => {
                    return Projid === sProjid && Cocode === sCocode && Legal === sLegal &&
                        Plant === sS4Plant;
                });

                that.getModel("dataModel").setProperty("/availableR3Plant", aRolloutProj);
            })
        },
        openGetR3DataDialog: function (aR3Plant) {
            let that = this;
            let oView = this.getView();
            if (!this._r3Dialog) {
                this._r3Dialog = Fragment.load({
                    id: oView.getId(),
                    name: "com.bosch.rbf0.cara.configcatalogue.view.fragment.UpdateFromR3Dialog",
                    controller: this
                }).then(function (oDialog) {
                    oView.addDependent(oDialog);
                    return oDialog;
                });
            }
            this._r3Dialog.then(function (oDialog) {
                oDialog.open();
                // Trigger request to get R3 data
                let sActivity = oDataContext.Activity;
                let mViewNameDecoder = that.getModel("valueCaptureSearchModel").getProperty("/s4ViewNameDecoder");
                let aColRes = that.getModel("valueCaptureSearchModel").getProperty("/columnConfigList");
                let aViewSet = that.getView().getModel("valueCaptureSearchModel").getProperty("/viewNameList");

                that.setBusy(true);
                let aPromiseGetR3ConfigData = aViewSet.reduce((aSumArr, sViewNm) => {
                    aR3Plant.forEach((oR3PlantData) => {
                        let sCocode = oR3PlantData.R3cocode;
                        let sPlant = oR3PlantData.R3plant;
                        let sProjid = oR3PlantData.Projid;
                        let sR3System = oR3PlantData.Srcsys;
                        aSumArr.push(that.getService().getR3ConfigurationData(mViewNameDecoder[sViewNm], sCocode, sPlant, sActivity, sProjid, sR3System));

                    });
                    return aSumArr;
                }, []);

                Promise.allSettled(aPromiseGetR3ConfigData).then(function (aData) {
                    let aSumData = aData.reduce(function (aSumArr, oData) {
                        return aSumArr.concat(oData.value);
                    }, [])
                    let aS4FieldData = that.configValueDialog._mapR3ConfigurationDataToS4.call(that, aSumData, aColRes);
                    that.getModel("valueCaptureSearchModel").setProperty("/updatedR3ConfigData", aS4FieldData);
                }).catch(function (oError) {
                    console.log(oError);
                }).finally(function () {
                    that.setBusy(false);
                });

                that.configValueDialog._addR3NewCol.call(that, aColRes);
                that.configValueDialog._renderUpdatedR3Item.call(that, aColRes);
            });
        },

        saveConfigurationData: function () {
            let that = this;
            this.openBusyDialog("... saving configuration data").then((oBusyDialog)=>{
       
                let sActivity = oDataContext.Activity;
                let sClient = oDataContext.Client;
                let {
                    Cocode: sCocode,
                    Legal: sLegal,
                    Plant: sPlant,
                    Projid: sProjid,
                    Processtable: sBmsprocess
                } = that.getModel("selectionModel").getProperty("/urlParam");

                let oS4ConfigData = that.getView().getModel("valueCaptureSearchModel").getProperty("/S4ConfigData");
                let mViewNameDecoder = that.getModel("valueCaptureSearchModel").getProperty("/s4ViewNameDecoder");
                let aColumnConfig = that .getModel("valueCaptureSearchModel").getProperty("/columnConfigList");
            

                // Build payload
                let aPayload = [];
                let bIsValid = true;
                for (let sViewNm of Object.keys(oS4ConfigData)) {
                    for (let iIndex in oS4ConfigData[sViewNm]) {
                        let sRowNum = (parseInt(iIndex) + 1).toString();
                        for (let sFieldNm of Object.keys(oS4ConfigData[sViewNm][iIndex])) {
                            let sValue = oS4ConfigData[sViewNm][iIndex][sFieldNm].value;
                            
                            // Check required data
                            aColumnConfig.forEach(({id, viewNm, key})=> {
                                if (viewNm === sViewNm && id === sFieldNm && key === "X" && !sValue){
                                    // This data is not valid
                                    bIsValid = false;
                                    that.getModel("valueCaptureSearchModel").setProperty(`/S4ConfigData/${viewNm}/${iIndex}/${id}/valueState`, sap.ui.core.ValueState.Error);
                                    that.getModel("valueCaptureSearchModel").setProperty(`/S4ConfigData/${viewNm}/${iIndex}/${id}/valueStateMessage`, "This field is required");

                                    let oSelecteItem = that.byId("idIconTabBar").getItems().find((oItem) => oItem.getKey() === sViewNm);
                                    oSelecteItem.setIcon("sap-icon://alert");
                                    oSelecteItem.setIconColor(sap.ui.core.IconColor.Critical);
                                }
                            })
                            aPayload.push({
                                "Mandt": sClient,
                                "RowNm": sRowNum,
                                "R3system": "",
                                "ViewNm": mViewNameDecoder[sViewNm],
                                "Projid": sProjid,
                                "Cocode": sCocode,
                                "Plant": sPlant,
                                "Activity": sActivity,
                                "Bmsprocess": sBmsprocess,
                                "FieldNm": sFieldNm,
                                "Value": sValue,
                            })
                        }
                    }
                }
                
                if (!bIsValid){
                    oBusyDialog.close();
                    MessageBox.error("Please enter all required values");
                    return;
                }

                
                let aPromiseArr = [];
                for (let oPayload of aPayload) {
                    aPromiseArr.push(that.getService().saveConfigurationData(oPayload));
                }
                Promise.all(aPromiseArr).then(() => {
                    oBusyDialog.close();
                    MessageBox.success("Save configuration value success");
                }, () => {
                    oBusyDialog.close();
                    MessageBox.error("Error while trying to save configuration value");
                }).finally(() => {
                    that.setBusy(false);
                    that.byId("configValueDialog").close();
                })
            })
        },
        /**
         * Add new column to the R3 Table
         * * @param res - Column Details Array
         * @private
         */
        _addR3NewCol: function (res) {
            //sort based on position
            res.sort((a, b) => {
                return a.pos - b.pos;
            });
            var oTable = this.configValueDialog.getDialogR3ConfigValueTable.call(this);
            this._table1 = oTable;
            oTable.getColumns().length > 0 ? oTable.destroyColumns() : "";
            for (var i = 0; i < res.length; i++) {
                let oColumn = new sap.m.Column({
                    width: "12em",
                    header: new sap.m.Label({
                        text: res[i].name,
                        wrapping: true
                    })
                });
                oTable.addColumn(oColumn);
            }
        },
        _renderUpdatedR3Item: function (aS4ColVal) {
            let aCellTemplate = [];
            for (let oCol of aS4ColVal) {
                aCellTemplate.push(new sap.m.Text({
                    text: `{valueCaptureSearchModel>${oCol.viewNm}/${oCol.id}/value}`
                }));
            }
            this.configValueDialog.getDialogR3ConfigValueTable.call(this).bindAggregation("items", {
                path: "valueCaptureSearchModel>/updatedR3ConfigData",
                template: new sap.m.ColumnListItem({
                    cells: aCellTemplate
                })
            })
        },
        // Map raw S4 data to table data
        _mapConfigurationDataToTableData: function (aS4RawData) {
            let mViewNameEncoder = this.getModel("valueCaptureSearchModel").getProperty("/s4ViewNameEncoder");
            let oS4Data = {};
            for (let oData of aS4RawData) {
                let sR4Id = oData.FieldNm;
                let sR4ViewNm = mViewNameEncoder[oData.ViewNm];
                let sValue = oData.Value;
                let iRowNm = parseInt(oData.RowNm.trim());

                if (!oS4Data[sR4ViewNm]) {
                    oS4Data[sR4ViewNm] = []
                }

                oS4Data[sR4ViewNm][iRowNm - 1] = oS4Data[sR4ViewNm][iRowNm - 1] || {};
                oS4Data[sR4ViewNm][iRowNm - 1][sR4Id] = {
                    ...oData,
                    valueStateMessage: "",
                    value: sValue
                }
            }

            return oS4Data;
        },
        _mapR3ConfigurationDataToS4: function (aR3Data, aS4ColVal) {
            let mViewNameEncoder = this.getModel("valueCaptureSearchModel").getProperty("/s4ViewNameEncoder");
            let iArrLength = 0;
            for (let oData of aR3Data) {
                iArrLength = Math.max(parseInt(oData.RowNm.trim()), iArrLength);
            }
            let aS4Data = Array(iArrLength).fill(null); // Fill({}) always refer to the same object
            for (let oData of aR3Data) {
                let sR3ViewNm = mViewNameEncoder[oData.ViewNm];
                let sR3Id = oData.FieldNm;
                let sValue = oData.Value;
                let iRowNm = parseInt(oData.RowNm.trim());

                if (!aS4Data[iRowNm - 1]) {
                    aS4Data[iRowNm - 1] = {};
                }
                // This can be optimize by using map
                for (let {
                        id,
                        viewNm
                    }
                    of aS4ColVal) {
                    if (sR3ViewNm == viewNm && sR3Id == id) {
                        aS4Data[iRowNm - 1][viewNm] = aS4Data[iRowNm - 1][viewNm] || {};
                        aS4Data[iRowNm - 1][viewNm][id] = {
                            isNew: true,
                            value: sValue
                        };
                    } else {
                        aS4Data[iRowNm - 1][viewNm] = aS4Data[iRowNm - 1][viewNm] || {};
                        aS4Data[iRowNm - 1][viewNm][id] = aS4Data[iRowNm - 1][viewNm][id] || {
                            isNew: true,
                            value: ""
                        };
                    }
                }
            }
            return aS4Data;
        },

        onDeleteS4ConfigDataRow: function (oEvent) {
            let that = this;
            let oItem = oEvent.getSource().getParent();
            let oTable = oItem.getParent();
            let sCurrentView = this.byId("idIconTabBar").getSelectedKey();
            let oData = oItem.getBindingContext("valueCaptureSearchModel").getObject();
            let mViewNameDecoder = that.getModel("valueCaptureSearchModel").getProperty("/s4ViewNameDecoder");
            that.openBusyDialog("... deleting configuration").then((oBusyDialog)=> {
    
                let aPromiseRemoveConfigValue = [];
                for (let sFieldNm of  Object.keys(oData)) {
                    if (!oData[sFieldNm].isNew){
                        let oPayload = oData[sFieldNm];
                        aPromiseRemoveConfigValue.push(this.getService().deleteConfigurationData(oPayload));
                    }
                }
                
                
                
                Promise.allSettled(aPromiseRemoveConfigValue).then((oResult)=>{
                    let bIsHasError = false;
                    oResult.forEach(({status, reason})=>{
                        if (status === "rejected" && reason.statusCode !== 400){
                            bIsHasError = true;
                        } 
                    });
                    
                    
                    if (bIsHasError){
                        MessageBox.error("Error while trying delete configuration data")
                        return;
                    } else {
                        let iDeleteIndex = oTable.indexOfItem(oItem);
                        let sBindingPath = oTable.getBinding("items").getPath();
                        let aBindingData = oTable.getBinding("items").getModel().getProperty(sBindingPath);
                        aBindingData.splice(iDeleteIndex, 1);
                        oTable.getBinding("items").getModel().setProperty(sBindingPath, aBindingData);
                    }
                }).finally(()=> {
                    oBusyDialog.close()
                })
            })
        },
        onCreateNewEntry: function (oEvent) {
            let sCurrentView = this.byId("idIconTabBar").getSelectedKey();
            let aData = this.getModel("valueCaptureSearchModel").getProperty("/S4ConfigData/" + sCurrentView) || [] ;
            let aColRes = this.getModel("valueCaptureSearchModel").getProperty("/columnConfigList");
            let oNewData = {};
            for (let {
                    id,
                    viewNm
                }
                of aColRes) {
                if (viewNm === sCurrentView){
                    oNewData[id] = {
                        isNew: true,
                        value: "",
                        valueStateMessage: ""
                    }
                }
            }

            aData.push(oNewData);
            this.getModel("valueCaptureSearchModel").setProperty("/S4ConfigData/" + sCurrentView, aData);

            if (aData.length > 0) {
                this.getView().byId("idSaveBtn").setEnabled(true);

            } else {
                this.getView().byId("idSaveBtn").setEnabled(false);
            }
        },
        onReturnBtnPress: function (oEvent) {
            this.byId("configValueDialog").close();
        },
        onSaveBtnPress: function (oEvent) {
            this.configValueDialog.saveConfigurationData.call(this);
        },
        onR3Close: function (oEvent) {
            if (this._r3Dialog) {
                this.getView().byId("r3Dialog").close();
            }
        },
        onR3Copy: function (oEvent) {
            let bHasData = false;
            let oConfigData = this.getModel("valueCaptureSearchModel").getProperty("/S4ConfigData");
            for (let oContext of this.configValueDialog.getDialogR3ConfigValueTable.call(this).getSelectedContexts()) {
                let oData = oContext.getModel().getProperty(oContext.getPath()); // { view0: {field}, view1: {field}}
                for (let sViewName of Object.keys(oData)){
                    oConfigData[sViewName].push(oData[sViewName]);
                    bHasData = true;
                }
            }
            if (bHasData) {
                this.getView().byId("idSaveBtn").setEnabled(true);
            } else {
                this.getView().byId("idSaveBtn").setEnabled(false);
            }

            this.getModel("valueCaptureSearchModel").setProperty("/S4ConfigData", oConfigData);

            if (this._r3Dialog) {
                this.getView().byId("r3Dialog").close();
            }
        }
    }
})